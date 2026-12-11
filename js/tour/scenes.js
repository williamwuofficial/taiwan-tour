// The film, as data. Each scene is a run of photographs; each shot is
// [photo, line, { z: [from, to] zoom, x: [from, to], y: [from, to] pan (0–1), water: how far down the water starts, fx, cut }].
const S = (id, by, name, zh, shots) => ({ id, by, name, zh, shots: shots.map(([k, line, o = {}]) => ({ k, line, ...o })) });
export const scenes = [
  S('taipei', 'train', 'Leaving Taipei', '臺北', [
    ['taipei10115', 'The sun goes, and a 508-metre stalk of glass bamboo lights up in its place.', { z: [1.22, 1.06], y: [0.35, 0.45], fx: 'birds' }],
    ['tpe22', 'On the Tamsui River, Dadaocheng Wharf gathers for the last of the colour.', { x: [0.3, 0.7], water: 0.5 }],
    ['taipei10118', 'Seven million people switch on the lights.', { z: [1.05, 1.2], y: [0.4, 0.3] }],
    ['train221', 'Then doors, a chime, and the fast line south.', { x: [0.8, 0.45] }]]),
  S('gaomei', 'train', 'Gaomei Wetlands', '高美濕地', [
    ['gm22', 'The tide slides out and leaves the sky lying on the sand.', { z: [1.2, 1.06], x: [0.35, 0.6], water: 0.78, fx: 'birds' }],
    ['gaomei6', 'A boardwalk heads straight for the horizon.', { z: [1.04, 1.2], y: [0.6, 0.5] }],
    ['gaomei11', 'A line of turbines walks away along the Taiwan Strait.', { x: [0.2, 0.8], water: 0.72 }],
    ['gaomei25', 'Stay until the water and the air are the same colour.', { z: [1.16, 1.05], water: 0.52 }]]),
  S('sunmoon', 'boat', 'Sun Moon Lake', '日月潭', [
    ['sun25', 'Before six, the hills hold still and the whole lake turns pink.', { z: [1.05, 1.18], water: 0.62, fx: 'mist' }],
    ['sun26', 'The first boats wait at the pier.', { x: [0.7, 0.35], water: 0.6, fx: 'mist' }],
    ['sun27', 'Wenwu Temple looks down over the water from the north shore.', { y: [0.8, 0.45], fx: 'mist' }],
    ['sunmoon29', 'Cast off for Xuanguang Temple, Lalu Island and Ita Thao.', { z: [1.18, 1.05], x: [0.4, 0.6], water: 0.55 }]]),
  S('alishan', 'bus', 'Alishan', '阿里山', [
    ['ali257', 'The road climbs until the trees are older than any map of them.', { y: [0.85, 0.4], fx: 'mist' }],
    ['alishan5', 'A forest railway has been coming up here since 1912.', { z: [1.04, 1.18], fx: 'mist' }],
    ['alishan24', 'In March it runs through a tunnel of cherry blossom.', { x: [0.2, 0.6], fx: 'petals' }],
    ['alishan15', 'Wake at four. Walk up to Zhushan. Wait for this.', { z: [1.2, 1.05], y: [0.5, 0.4] }]]),
  S('lotus', 'car', 'Lotus Pond', '蓮池潭', [
    ['dragontiger28', 'Two pagodas stand on their own reflections in Kaohsiung.', { z: [1.25, 1.06], x: [0.8, 0.5], water: 0.56, fx: 'birds' }],
    ['dragontiger10', 'Go in through the dragon. Come out through the tiger.', { x: [0.2, 0.8], water: 0.86 }],
    ['dragontiger3', 'Your bad luck stays behind on the stairs.', { y: [0.9, 0.25] }]]),
  S('loveriver', 'boat', 'Love River', '愛河', [
    ['kao212', 'Kaohsiung works until the sky turns apricot, then takes the ferry home.', { x: [0.3, 0.7], water: 0.74 }],
    ['kao227', 'Great Harbor Bridge swings open for the tall masts.', { z: [1.2, 1.05], water: 0.5 }],
    ['loveriver7', 'After dark, the river belongs to the gondolas.', { z: [1.06, 1.22], x: [0.4, 0.6], water: 0.3 }],
    ['loveriver0', 'And at its mouth, the music center throws light at the stars.', { x: [0.2, 0.7], water: 0.62 }]]),
  S('kenting', 'bus', 'Kenting', '墾丁', [
    ['kenting2', 'The road runs out of north. Everything from here is beach.', { x: [0.2, 0.75], water: 0.74 }],
    ['ken25', 'Windows down past Longpan Park.', { z: [1.02, 1.22], y: [0.55, 0.5] }],
    ['kenting18', 'Eluanbi Lighthouse, the Light of East Asia, has gun slits.', { x: [0.25, 0.6], z: [1.12, 1.12] }],
    ['ken228', 'Sail Rock at the end of the day.', { z: [1.2, 1.05], fx: 'birds' }]]),
  S('duoliang', 'train', 'Duoliang', '多良', [
    ['duoliang33', 'Out of the mountains, and there is nothing left but Pacific.', { x: [0.15, 0.7], water: 2 }],
    ['duoliang50', 'Trains stopped calling at Duoliang in 2006. People never did.', { z: [1.05, 1.2], x: [0.4, 0.55] }],
    ['duoliang22', 'Red railings, one tunnel, and the prettiest platform in Taiwan.', { z: [1.2, 1.06], x: [0.5, 0.4], fx: 'birds' }]]),
  S('chishang', 'train', 'Chishang', '池上', [
    ['chishang0', 'Wind goes through the rice like a hand through hair.', { x: [0.75, 0.25], z: [1.12, 1.12], fx: 'birds' }],
    ['chishang9', 'Two mountain ranges, one valley, no power lines.', { z: [1.2, 1.05] }],
    ['chishang21', 'A road this empty was always going to become famous.', { z: [1.03, 1.2], y: [0.6, 0.5] }],
    ['chi214', 'Come back in November, when all of it turns to gold.', { x: [0.35, 0.65] }]]),
  S('taroko', 'train', 'Taroko & Qingshui', '太魯閣', [
    ['tar28', 'A river took a few million years and cut straight through marble.', { y: [0.15, 0.75], fx: 'mist' }],
    ['taroko16', 'The Eternal Spring Shrine as it was. The 2024 earthquake closed the path to it.', { z: [1.05, 1.22], y: [0.4, 0.5] }],
    ['tar225', 'Then the mountains reach the sea and simply fall in.', { z: [1.2, 1.05], x: [0.3, 0.7] }],
    ['taroko10', 'Qingshui Cliffs: up to a kilometre, all at once.', { x: [0.2, 0.7], water: 0.66, fx: 'birds' }]]),
  S('pingxi', 'train', 'Pingxi & Shifen', '平溪・十分', [
    ['train210', 'A one-car train follows the old coal line inland.', { z: [1.05, 1.22], x: [0.4, 0.4] }],
    ['pingxi21', 'In Shifen the tracks are the high street.', { z: [1.04, 1.24] }],
    ['pingxi44', 'Round the bend, the widest waterfall in Taiwan keeps its own rainbow.', { x: [0.3, 0.7], fx: 'mist' }],
    ['pingxi15', 'Write one wish. Let go.', { z: [1.04, 1.16], y: [0.8, 0.3], fx: 'lanterns' }]]),
  S('jiufen', 'cafe', 'Jiufen Teahouse', '九份', [
    ['jiu22', 'The gold ran out. The village stayed, all stairs and lanterns.', { z: [1.2, 1.05], x: [0.4, 0.5] }],
    ['jiufen14', 'Follow the red light up.', { z: [1.04, 1.22], y: [0.7, 0.4], fx: 'rain' }],
    ['jiufen1', 'Somewhere above you, somebody is pouring oolong.', { x: [0.25, 0.75], fx: 'rain' }],
    ['jiu211', 'Take the seat by the window and let the harbour come on.', { x: [0.2, 0.7] }]]),
  S('beitou', 'spa', 'Beitou Hot Spring', '北投溫泉', [
    ['beitou5', 'The valley breathes.', { z: [1.05, 1.2], fx: 'steam' }],
    ['beitou11', 'The water is jade green, close to boiling, and not for bathing.', { z: [1.2, 1.05], water: 0.45, fx: 'steam' }],
    ['beitou17', 'The old bathhouse keeps its own cherry tree.', { x: [0.2, 0.7], z: [1.14, 1.14], fx: 'petals' }],
    ['beitou6', 'Sink in. The last train home is hours away.', { z: [1.05, 1.18], fx: 'steam' }]]),
];
