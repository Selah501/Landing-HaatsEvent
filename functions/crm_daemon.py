import os
import sys
import time
import re
import ctypes
import threading
import requests
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler

# RTDB 설정 (crm_shared.py와 동일한 URL 사용)
RTDB_URL = "https://flyer-event-page-2026-default-rtdb.firebaseio.com"
DIAGNOSE_REQUEST_URL = f"{RTDB_URL}/system/diagnose_request.json"
DIAGNOSE_RESULT_URL  = f"{RTDB_URL}/system/diagnose_result.json"

# Windows 환경에서 한글 출력 오류 방지
if sys.stdout is None:
    import io
    sys.stdout = io.StringIO()
    sys.stderr = io.StringIO()
elif sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

# 공통 모듈 임포트
from crm_shared import WATCH_DIR, WATCH_DIRS, SYNC_WATCH_DIR, load_processed_sync_files, mark_sync_file_processed, process_audio_file, logger, update_daemon_status, ping_supabase_keepalive, run_db_integrity_audit

PID_FILE = os.path.join(os.path.dirname(__file__), "crm_daemon.pid")
HEARTBEAT_FILE = os.path.join(os.path.dirname(__file__), "crm_daemon_heartbeat.txt")

def is_already_running():
    if os.path.exists(PID_FILE):
        try:
            with open(PID_FILE) as f:
                content = f.read().strip()
                if not content:
                    os.remove(PID_FILE)
                    return False
                old_pid = int(content)
            
            # Windows에서 해당 PID가 살아있는지 정밀 확인
            kernel32 = ctypes.windll.kernel32
            # PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
            handle = kernel32.OpenProcess(0x1000, 0, old_pid)
            if handle:
                exit_code = ctypes.c_ulong()
                res = kernel32.GetExitCodeProcess(handle, ctypes.byref(exit_code))
                kernel32.CloseHandle(handle)
                
                # STILL_ACTIVE (259) 상태인 경우에만 살아있는 것으로 간주
                if res and exit_code.value == 259:
                    return True
            
            # 프로세스가 없거나 이미 종료(STILL_ACTIVE 아님)된 경우
            logger.info(f"기존 프로세스(PID: {old_pid})가 비정상 종료된 상태입니다. 찌꺼기 락 파일을 삭제합니다.")
            os.remove(PID_FILE)
            return False

        except Exception as e:
            logger.error(f"기존 PID 확인 중 오류: {e}")
            try:
                os.remove(PID_FILE)
            except:
                pass
            return False
    return False

def write_pid():
    with open(PID_FILE, "w") as f:
        f.write(str(os.getpid()))

def cleanup_pid():
    if os.path.exists(PID_FILE):
        try:
            os.remove(PID_FILE)
        except:
            pass

def write_heartbeat():
    try:
        with open(HEARTBEAT_FILE, "w") as f:
            f.write(time.strftime('%Y-%m-%dT%H:%M:%S'))
        
        # 8시간에 한 번씩만 RTDB로 전송하도록 주기 조절 (count는 전역변수 사용이 번거로우니, 스캔 주기마다 하되 여기서 조절)
        # 5분(300초) 주기로 이 함수가 호출됨. (하루 288번)
        # 하루 3번 하트비트를 날리려면 대략 8시간(28800초) 간격.
        current_time = time.time()
        if not hasattr(write_heartbeat, "last_rtdb_time") or current_time - write_heartbeat.last_rtdb_time >= 28800:
            update_daemon_status("OK", "데몬 정상 작동 중")
            ping_supabase_keepalive()
            run_db_integrity_audit()
            write_heartbeat.last_rtdb_time = current_time
    except Exception as e:
        logger.error(f"하트비트 기록 실패: {e}")


# ─────────────────────────────────────────────────────────
# 진단 기능: RTDB 폴링 + 로컬 폴더 스캔
# ─────────────────────────────────────────────────────────

def run_local_diagnosis():
    """WATCH_DIRS(Syncthing + 구글 드라이브)를 스캔하여 진단 결과를 딕셔너리로 반환"""
    AUDIO_EXTS = {'.m4a', '.mp3', '.wav', '.amr'}
    responded_at = int(time.time() * 1000)
    result = {
        'respondedAt': responded_at,
        'status': 'UNKNOWN',
        'message': '',
        'pendingCount': 0,
        'lastFileDate': None
    }
    try:
        pending_paths = []
        done_mtimes = []
        today_str = time.strftime('%y%m%d')
        today_processed = 0

        for wd in WATCH_DIRS:
            if not os.path.exists(wd):
                continue
            is_sync_dir = os.path.normcase(os.path.abspath(wd)) == os.path.normcase(os.path.abspath(SYNC_WATCH_DIR))
            for f in os.listdir(wd):
                fp = os.path.join(wd, f)
                if not os.path.isfile(fp):
                    continue
                if f.startswith('temp_upload_') or f.startswith('.syncthing.') or f.endswith('.tmp'):
                    continue
                if f.endswith('.done'):
                    done_mtimes.append(os.path.getmtime(fp))
                    if today_str in f:
                        today_processed += 1
                    continue
                if os.path.splitext(f)[1].lower() in AUDIO_EXTS:
                    if _is_already_processed_anywhere(f):
                        done_mtimes.append(os.path.getmtime(fp))
                        if today_str in f:
                            today_processed += 1
                    elif not is_sync_dir or (re.search(r'_(\d{6})_', f) and re.search(r'_(\d{6})_', f).group(1) >= '261202'):
                        pending_paths.append(fp)

        result['pendingCount'] = len(pending_paths)
        if done_mtimes:
            result['lastFileDate'] = time.strftime('%Y-%m-%d %H:%M', time.localtime(max(done_mtimes)))

        if pending_paths:
            result['status'] = 'PROCESSING'
            result['message'] = f'미처리 파일 {len(pending_paths)}건 발견. 즉시 요약 시작합니다.'
            for fp in pending_paths:
                try:
                    process_audio_file(fp)
                except Exception as e:
                    logger.error(f"[진단 트리거] 처리 실패: {fp} - {e}")
        elif today_processed > 0:
            result['status'] = 'DONE'
            result['message'] = f'오늘 처리된 통화 {today_processed}건 확인됨. Syncthing 및 통화 AI 정상 작동 중입니다.'
        else:
            result['status'] = 'NO_FILE'
            result['message'] = 'PC 수신 폴더(Syncthing)에 오늘자 통화 녹음 파일이 아직 없습니다.'

    except Exception as e:
        result['status'] = 'ERROR'
        result['message'] = str(e)
        logger.error(f"[진단] 스캔 중 오류: {e}")

    return result


def diagnose_polling_thread():
    """RTDB를 5초마다 폴링하여 진단 요청이 들어오면 처리"""
    last_processed_ts = 0
    logger.info("[진단 리스너] RTDB 폴링 시작 (5초 주기)")
    while True:
        try:
            resp = requests.get(DIAGNOSE_REQUEST_URL, timeout=5)
            if resp.status_code == 200:
                data = resp.json()
                if data and isinstance(data, dict):
                    req_ts = data.get('timestamp', 0)
                    # 새로운 요청인 경우에만 처리
                    if req_ts > last_processed_ts:
                        last_processed_ts = req_ts
                        logger.info(f"[진단 리스너] 웹 진단 요청 수신 (ts={req_ts}). 로컬 스캔 시작...")
                        diag_result = run_local_diagnosis()
                        # 결과를 RTDB에 저장
                        write_resp = requests.put(DIAGNOSE_RESULT_URL, json=diag_result, timeout=10)
                        if write_resp.status_code == 200:
                            logger.info(f"[진단 리스너] 결과 전송 완료: {diag_result['status']}")
                        else:
                            logger.error(f"[진단 리스너] RTDB 결과 쓰기 실패: {write_resp.text}")
        except Exception as e:
            logger.error(f"[진단 리스너] 폴링 오류: {e}")
        time.sleep(5)


def _is_already_processed_anywhere(filename):
    if filename in load_processed_sync_files():
        return True
    if WATCH_DIR and os.path.exists(os.path.join(WATCH_DIR, filename + ".done")):
        return True
    return False


class AudioHandler(FileSystemEventHandler):
    def _handle_path(self, filepath):
        filename = os.path.basename(filepath)
        ext = os.path.splitext(filepath)[1].lower()
        if filename.startswith("temp_upload_") or filename.startswith(".syncthing.") or filename.endswith(".tmp"):
            return
        if ext in ['.m4a', '.mp3', '.wav', '.amr']:
            if _is_already_processed_anywhere(filename):
                mark_sync_file_processed(filename)
                return
            is_sync_dir = os.path.normcase(os.path.abspath(filepath)).startswith(os.path.normcase(os.path.abspath(SYNC_WATCH_DIR)))
            if is_sync_dir:
                m_dt = re.search(r'_(\d{6})_', filename)
                if not m_dt or m_dt.group(1) < "261202":
                    mark_sync_file_processed(filename)
                    return
            process_audio_file(filepath)

    def on_created(self, event):
        if not event.is_directory:
            self._handle_path(event.src_path)

    def on_moved(self, event):
        if not event.is_directory:
            self._handle_path(event.dest_path)

def scan_directory(first_run=False):
    if first_run:
        logger.info("기존 파일 스캔 중 (파일명 기준 2026년 8월 1일 이후 미처리 파일만 처리)...")
    
    current_time = time.time()
    
    for watch_dir in WATCH_DIRS:
        if not os.path.exists(watch_dir):
            continue
        is_sync_dir = os.path.normcase(os.path.abspath(watch_dir)) == os.path.normcase(os.path.abspath(SYNC_WATCH_DIR))
        for filename in os.listdir(watch_dir):
            filepath = os.path.join(watch_dir, filename)
            
            # 고아 temp 파일 삭제 로직 추가 (1시간 이상 된 임시 파일)
            if filename.startswith("temp_upload_"):
                try:
                    if os.path.isfile(filepath):
                        mtime = os.path.getmtime(filepath)
                        if current_time - mtime > 3600: # 1시간 초과
                            os.remove(filepath)
                            logger.info(f"오래된 임시 파일 삭제됨: {filename}")
                except Exception:
                    pass
                continue

            if filename.startswith(".syncthing.") or filename.endswith(".tmp"):
                continue
                
            ext = os.path.splitext(filepath)[1].lower()
            if os.path.isfile(filepath) and ext in ['.m4a', '.mp3', '.wav', '.amr'] and not filename.endswith('.done'):
                if _is_already_processed_anywhere(filename):
                    if is_sync_dir:
                        mark_sync_file_processed(filename)
                    continue
                
                # 파일명에서 260804 형식의 날짜 추출 (기본 통화녹음 앱 포맷: 통화녹음 01012345678_260804_143022.m4a)
                match = re.search(r'_(\d{6})_', filename)
                is_recent = False
                
                if match:
                    file_date = match.group(1)
                    # Syncthing 폴더는 2026년 12월 2일(261202) 이후 신규 파일만 처리, 기존 폴더는 260801 이후
                    cutoff = "261202" if is_sync_dir else "260801"
                    if file_date >= cutoff:
                        is_recent = True
                else:
                    # 날짜 패턴이 없는 파일은 Syncthing 폴더에서는 스킵
                    is_recent = not is_sync_dir
                    
                if is_recent:
                    process_audio_file(filepath)
                elif not is_sync_dir:
                    done_path = filepath + ".done"
                    try:
                        os.rename(filepath, done_path)
                        if first_run:
                            logger.info(f"[스킵] 파일명 기준 오래된 파일: {filename}")
                    except Exception:
                        pass
                else:
                    mark_sync_file_processed(filename)

    if first_run:
        logger.info("\n새로운 통화 녹음 파일을 기다리고 있습니다... 누락 방지를 위해 매 5분마다 주기적으로 재검사합니다.\n")

def main():
    if is_already_running():
        logger.warning("❌ crm_daemon이 이미 실행 중입니다. 중복 실행을 방지하기 위해 종료합니다.")
        sys.exit(1)
        
    write_pid()
    write_heartbeat()
    
    logger.info("AI CRM system started!")
    logger.info(f"감시 폴더: {', '.join(WATCH_DIRS)}")
    
    scan_directory(first_run=True)
    
    # RTDB 진단 요청 폴링 스레드 시작 (백그라운드)
    diag_thread = threading.Thread(target=diagnose_polling_thread, daemon=True)
    diag_thread.start()
    
    event_handler = AudioHandler()
    observer = Observer()
    for wd in WATCH_DIRS:
        observer.schedule(event_handler, wd, recursive=False)
    observer.start()
    
    try:
        count = 0
        while True:
            time.sleep(1)
            count += 1
            if count >= 300: # 5분(300초)마다 주기적 재검사 및 하트비트 갱신
                count = 0
                write_heartbeat()
                scan_directory(first_run=False)
    except KeyboardInterrupt:
        logger.info("종료 신호 수신. 데몬을 중지합니다.")
        observer.stop()
    except Exception as e:
        logger.error(f"예기치 않은 데몬 종료: {e}")
    finally:
        observer.join()
        cleanup_pid()

if __name__ == "__main__":
    main()
