export const CONCEPT = {
  bg: '/img/mute-key.jpg',
  paraH: 'Topic',
  para: '핸드폰을 부착하는 순간, 핸드폰의 모든 알림을 모바일과 비슷한 폼의 디스플레이를 통해 블러리하게 필터링을 해주는 디바이스. 정보를 확인하고 싶을때 다가가면 화면이 뚜렷해짐',
  keywords: ['소리 대신 빛', '가까이 가면 선명하게', '정보의 선택'],
};

export const TOPIC = {
  heading: ['Light Instead', 'of a Ring'],
  cols: [
    ['Situation', '쉬고 싶은 순간에도 손에 쥔 휴대폰 알림은 소리와 진동으로 계속 주위를 끌어당김'],
    ['Problem', '알림을 끄면 중요한 연락을 놓칠까 불안하고, 켜두면 온전히 휴식을 취할 수가 없음'],
    ['UX Approach', '휴대폰을 기기뒤에 걸어 격리한채, 알람 소리 대신 고인 빛의 흔들림으로 바꿔 조용히 신호만을 전함'],
  ],
};

export const MODEL_SRC = '/img/nm-model.json';

// notification screens: picking one plays its video on the 3D model's LED panel
export const MODES = [
  { label: '기본', thumb: '/img/mute-scr-1c.jpg', video: '/img/mute-ui-1.mp4' },
  { label: '메시지', thumb: '/img/mute-scr-2c.jpg', video: '/img/mute-ui-2.mp4' },
  { label: '전화', thumb: '/img/mute-scr-3c.jpg', video: '/img/mute-ui-3.mp4' },
  { label: '앱 알림', thumb: '/img/mute-scr-4.jpg', video: '/img/mute-ui-4.mp4' },
];

// each step shows a left and a right panel side by side
export const FLOW = [
  [
    { title: '격리', text: '모바일을 제품 후면에 부착하고 두면 앞의 디스플레이와 연동, 평소에는 엠비언트한 무드 메이커처럼 음악과 일렁임', src: '/img/mute-fl-1a.jpg' },
    { title: '뮤트', text: '알림이 왔을때 소리가 뮤트되며 나지 않아 사용자가 확인, 알림이 지나가면 소리 다시 복귀', src: '/img/mute-fl-1b.jpg' },
  ],
  [
    { title: '먼 상황', text: '한 구석에서 알람이 오더라도 일렁이는 빛 정도로 표출하여 사용자 선택에 따라 알림을 확인하거나 하지 않을 수 있음', src: '/img/mute-fl-2a.jpg' },
    { title: '가까운 상황', text: '사용자가 정보확인을 위해 모바일을 가지러 접근하면 디테일한 정보가 팝업', src: '/img/mute-fl-2b.jpg' },
  ],
];

const GRID_ROWS = [3, 4, 4, 4, 4, 4, 4, 3];

export const VIEW = {
  main: { src: '/img/mute-vw-a.jpg', alt: 'The Alert Blur prototype showing a large blurred clock on its LED panel' },
  sub: { src: '/img/mute-vw-b.jpg', alt: 'The LED panel being tested next to a laptop' },
  grid: GRID_ROWS.flatMap((n, r) => Array.from({ length: n }, (_, c) => `/img/nm-f${r}${c}.jpg`)),
};
