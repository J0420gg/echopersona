// Museum room assignments, separate from story availability.
// Story modules can be attached here as more exhibits become available.
export const exhibits = [
  {
    id: 'hongwu', roomId: '95', image: 'assets/home-scene.webp', imageStyle: 'ewer',
    name: {zh: '洪武釉里红缠枝莲纹执壶', en: 'Hongwu Ewer with Underglaze-Red Lotus Scrolls'},
    era: {zh: '明 · 洪武｜1368–1398年', en: 'Ming · Hongwu, 1368–1398'},
    location: {zh: '95号展厅', en: 'Room 95'},
    story: 'hongwu', next: 'dragon',
  },
  {
    id: 'dragon', roomId: '33', image: 'assets/dragon-tiles-small.webp', imageLarge: 'assets/dragon-tiles-large.webp', imageStyle: 'tiles',
    name: {zh: '明代龙纹琉璃屋脊构件组', en: 'Ming Glazed Roof-Ridge Tiles with Dragons'},
    era: {zh: '明代｜1368–1644年', en: 'Ming dynasty, 1368–1644'},
    location: {zh: '33号展厅', en: 'Room 33'},
    story: 'dragon', next: 'hongwu',
  },
  {
    id: 'censer', roomId: '33', image: 'assets/crane-censer-small.webp', imageLarge: 'assets/crane-censer-large.webp', imageStyle: 'censer',
    name: {zh: '乾隆时期鹤足掐丝珐琅大香炉', en: 'Qianlong Cloisonné Incense Burner with Crane Supports'},
    era: {zh: '清 · 乾隆｜1736–1795年', en: 'Qing · Qianlong, 1736–1795'},
    location: {zh: '实际展厅 · 33号展厅', en: 'Museum location · Room 33'},
    source: 'https://www.britishmuseum.org/collection/object/A_1931-0414-1-2',
    story: null, next: null,
  },
];

export const guideCopy = {
  zh: {
    title: 'EchoPersona', guide: '文物导览', choose: '选择场馆', china: '中国馆', europe: '欧洲馆',
    chinaSub: '瓷器、琉璃与珐琅中的旧时光', europeSub: '艺术与文明的另一段旅程',
    enter: '进入场馆', closed: '暂未开放', closedNote: '本导览内容尚未开放。',
    hall: n => `${n}号馆`, groupNote: '导览分组 · 非实际展厅编号',
    chinaInfo: '从明代到清代，循着烛光，走近三件器物。',
    scroll: '向上滑动 · 轻触文物开启故事', back: '返回', all: '所有场馆',
    gallery: '返回中国馆', soon: '故事即将开放', available: '故事已开放',
    count: '三件文物 · 两段故事已开放', room: '实际展厅信息',
    rooms: '中国相关展品分布于33号及95号展厅。请以单件展品位置为准。',
    next: '下一个推荐展品', nextAction: '前往展品', photoError: '图片暂时无法载入',
    pendingNote: '这件文物的故事正在准备中。',
  },
  en: {
    title: 'EchoPersona', guide: 'ARTIFACT GUIDE', choose: 'Choose a gallery', china: 'China', europe: 'Europe',
    chinaSub: 'Memories in porcelain, glazed clay and enamel', europeSub: 'Another journey through art and civilisation',
    enter: 'Enter gallery', closed: 'Not yet available', closedNote: 'This part of the guide is not yet available.',
    hall: n => `Hall ${n}`, groupNote: 'Guide groups · not museum room numbers',
    chinaInfo: 'Three objects, from Ming to Qing. Follow the candlelight.',
    scroll: 'Swipe up · Tap an object to explore', back: 'Back', all: 'All galleries',
    gallery: 'Back to China', soon: 'Story coming soon', available: 'Story available',
    count: 'Three objects · Two stories available', room: 'Museum rooms',
    rooms: 'Chinese collections are in Rooms 33 and 95. Check the location of each object.',
    next: 'Next recommended object', nextAction: 'Explore this object', photoError: 'Image unavailable',
    pendingNote: 'The story of this object is being prepared.',
  },
};

export const rooms = [
  {id:'33',level:1,name:{zh:'中国与南亚',en:'China and South Asia'}},
  {id:'95',level:2,name:{zh:'中国陶瓷',en:'Chinese ceramics'}},
];
Object.assign(guideCopy.zh, {map:'展厅地图', mapHint:'轻触展厅，走近其中的文物', schematic:'位置示意，非等比例', roomLabel:n=>`${n}号展厅`, empty:'本导览暂未收录该展厅展品', backMap:'返回展厅地图'});
Object.assign(guideCopy.en, {map:'Gallery map', mapHint:'Tap a room to explore its objects', schematic:'Schematic · not to scale', roomLabel:n=>`Room ${n}`, empty:'This guide does not yet include objects from this room.', backMap:'Back to gallery map'});
