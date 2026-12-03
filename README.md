# newharam-assets

「뉴하람 시」 3D 게임에서 불러 쓰는 파일 보관소입니다. 게임 코드와 학생 기록은 여기에 없습니다(구글 시트에 있음).

| 폴더 | 내용 |
|---|---|
| `characters/pc/` | 노트북용 인물 모델 (VRM, 텍스처 최대 1024px) |
| `characters/mobile/` | 휴대폰용 인물 모델 (VRM, 텍스처 최대 512px) |
| `characters/index.json` | 인물 이름·크기 보정값 |
| `motions/` | 게임용으로 변환한 동작 데이터 (VRM 표준 뼈대 기준) |

인물 원본은 선생님이 VRoid Studio로 만든 것이고, 동작은 Mixamo 동작을 게임 형식으로 변환한 것입니다.

## 게임

| 경로 | 내용 |
|---|---|
| `game/` | 실행 파일 (체험 주소: https://dydth-cyber.github.io/newharam-assets/game/) |
| `apps-script/` | 구글 시트에 붙여 넣는 코드 (`Code.gs`, `Index.html`) — 로그인·저장 |
| `src/` | 게임 원본 코드 (three.js + @pixiv/three-vrm, esbuild로 묶음) |
| `models/bitty.glb` | 구형 로봇 모델 (RobotExpressive, Tomás Laulhé, CC0) |

세계 지도 문항은 Natural Earth 자료(world-atlas, 공개 자료)를 씁니다.
| `models/props/` | 배경 소품 (KayKit Prototype·Space Base·City Builder·Furniture·Restaurant Bits, Kay Lousberg, CC0) |
