# Budget Book

Windows, Linux, macOS에서 같은 데이터를 간편하게 기록하는 오프라인 데스크톱 가계부입니다. 운영체제를 자동 감지해 Windows의 Segoe UI, macOS의 시스템 UI, Linux의 Ubuntu/Cantare 계열 디자인을 적용합니다.

## 주요 기능

- 수입·지출 내역 추가, 수정, 삭제
- 선택한 월의 수입·지출·잔액 자동 계산(수입 미입력 시 월 예산에서 지출 차감)
- 검색/분류 결과에 맞춰 표 하단에 지출 소계와 건수 표시
- 월 예산과 사용 진행률 표시
- 날짜별 수입·지출을 한눈에 보는 월간 달력
- 달력 날짜 클릭 후 해당 날짜 내역 바로 추가
- 현재 목록을 Excel에서 열 수 있는 UTF-8 CSV로 내보내기
- 인터넷이나 회원 가입 없이 PC 내부에 자동 저장
- 시스템 다크 모드 및 Windows/Linux/macOS별 기본 스타일 지원

## 다운로드 및 설치

저장소의 **Actions → Build desktop installers → Run workflow**를 실행하면 세 운영체제용 설치 파일이 각각 만들어집니다. 실행이 끝난 뒤 해당 작업의 **Artifacts**에서 운영체제에 맞는 파일을 받으세요.

| 운영체제 | Artifact | 실행 방법 |
| --- | --- | --- |
| Windows | `budget-book-windows` | `.exe` 설치 파일 또는 Portable `.exe` 실행 |
| macOS | `budget-book-macos` | `.dmg`를 열어 앱을 Applications로 이동하거나 `.zip` 압축 해제 |
| Linux | `budget-book-linux` | `.AppImage`에 실행 권한을 준 뒤 실행하거나 Debian/Ubuntu에서 `.deb` 설치 |

> 앱에 코드 서명이 적용되지 않은 개인 프로젝트 빌드이므로, 최초 실행 시 OS 보안 안내가 표시될 수 있습니다. 소스를 확인한 뒤 Windows에서는 “추가 정보 → 실행”, macOS에서는 앱을 Control-클릭해 “열기”를 선택할 수 있습니다.

Linux AppImage 실행 예시:

```bash
chmod +x "Budget Book-1.0.0.AppImage"
./"Budget Book-1.0.0.AppImage"
```

Debian/Ubuntu 설치 예시:

```bash
sudo apt install ./budget-book_1.0.0_amd64.deb
```

## 개발 환경에서 실행

Node.js 22 이상이 필요합니다.

```bash
git clone https://github.com/KTheES/budget_book.git
cd budget_book
npm install
npm start
```

테스트와 현재 OS용 패키지 생성:

```bash
npm test
npm run build
```

운영체제별 명령은 `npm run build:win`, `npm run build:linux`, `npm run build:mac`입니다. 다른 OS용 결과물은 해당 OS 또는 GitHub Actions에서 만드는 것을 권장합니다.

## 데이터 저장 위치

내역은 Electron의 운영체제별 앱 데이터 폴더 안 `budget-data.json`에 저장됩니다.

- Windows: `%APPDATA%/budget-book/`
- macOS: `~/Library/Application Support/budget-book/`
- Linux: `~/.config/budget-book/`

앱을 삭제하기 전에 필요한 내역을 **CSV 내보내기**로 백업하는 것을 권장합니다.

## 라이선스

[MIT](LICENSE)
