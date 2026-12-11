// Google Maps searches, official apps and the two railways. Apps and sites checked in December 2026.
const play = (id) => ['Android app', 'https://play.google.com/store/apps/details?id=' + id], ios = (id) => ['iPhone app', 'https://apps.apple.com/tw/app/id' + id];
export const mapUrl = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
// what to search for: at = the place itself, then each sight (by the start of its heading) and each place to eat
export const maps = {
  taipei101: { at: '台北101 Taipei 101', sights: { Elephant: '象山步道 Elephant Mountain Trail Taipei', 'The damper': '台北101觀景台 Taipei 101 Observatory' }, eat: { 'Din Tai Fung, Taipei 101': '鼎泰豐 101店', 'Tonghua Night Market': '臨江街觀光夜市 Tonghua Night Market' } },
  cks: { at: '中正紀念堂 Chiang Kai-shek Memorial Hall', sights: { Liberty: '自由廣場 Liberty Square Taipei', 'The twin': '國家戲劇院 National Theater Taipei' }, eat: { Jinfeng: '金峰滷肉飯 台北', 'Nanmen Market': '南門市場 台北' } },
  longshan: { at: '艋舺龍山寺 Lungshan Temple Taipei', sights: { Bopiliao: '剝皮寮歷史街區 Bopiliao Historic Block' }, eat: { 'Huaxi Street Night Market': '華西街觀光夜市' } },
  palace: { at: '國立故宮博物院 National Palace Museum Taipei', sights: { Zhishan: '至善園 Zhishan Garden Taipei' }, eat: { 'Silks Palace': '故宮晶華 Silks Palace', 'Shilin Night Market': '士林夜市 Shilin Night Market' } },
  raohe: { at: '饒河街觀光夜市 Raohe Night Market', sights: { Pepper: '福州世祖胡椒餅 饒河街', Ciyou: '松山慈祐宮 Ciyou Temple', Rainbow: '彩虹橋 松山 台北' } },
  yangmingshan: { at: '陽明山國家公園 Yangmingshan National Park', sights: { Xiaoyoukeng: '小油坑 Xiaoyoukeng', Thermal: '地熱谷 Beitou Thermal Valley', Qingtiangang: '擎天崗 Qingtiangang', Calla: '竹子湖 Zhuzihu' }, eat: { 'Beitou Market': '北投市場' } },
  tamsui: { at: '淡水老街 Tamsui Old Street', sights: { Lover: '淡水情人橋 Lover’s Bridge Tamsui', Fort: '淡水紅毛城 Fort San Domingo', 'The old': '淡水老街 Tamsui Old Street' } },
  yehliu: { at: '野柳地質公園 Yehliu Geopark', sights: { Queen: '野柳女王頭 Queen’s Head' }, eat: { 'Miaokou Night Market': '基隆廟口夜市' } },
  jiufen: { at: '九份老街 Jiufen Old Street', sights: { Shuqi: '豎崎路 九份', 'A teahouse': '九份 茶館 teahouse', 'Taro balls': '九份 芋圓', Jinguashi: '黃金博物館 Gold Museum Jinguashi' } },
  pingxi: { at: '十分老街 Shifen Old Street', sights: { Sky: '十分老街 Shifen Old Street', Shifen: '十分瀑布 Shifen Waterfall', Houtong: '猴硐貓村 Houtong Cat Village' } },
  taroko: { at: '太魯閣國家公園 Taroko National Park', sights: { Qingshui: '清水斷崖 Qingshui Cliffs', Tianxiang: '天祥 太魯閣 Tianxiang' }, eat: { 'Dongdamen Night Market': '東大門夜市 花蓮' } },
  chishang: { at: '池上 伯朗大道 Brown Avenue Chishang', sights: { Brown: '伯朗大道 Brown Avenue Chishang', 'A rice': '池上飯包 池上車站' } },
  duoliang: { at: '多良車站 Duoliang Station', eat: { 'Dawu Fishing Port': '大武漁港 台東' } },
  kenting: { at: '墾丁國家公園 Kenting National Park', sights: { Eluanbi: '鵝鑾鼻燈塔 Eluanbi Lighthouse', Baisha: '白沙灣 墾丁 Baisha Beach', Longpan: '龍磐公園 Longpan Park', Sail: '船帆石 Sail Rock Kenting' }, eat: { 'Kenting Street': '墾丁大街' } },
  loveriver: { at: '愛河 Love River Kaohsiung', sights: { 'The Love': '愛之船 國賓站 Love Boat Kaohsiung', 'Pier-2': '駁二藝術特區 Pier-2 Art Center', Great: '大港橋 Great Harbor Bridge Kaohsiung' }, eat: { 'Ruifeng Night Market': '瑞豐夜市', 'Liuhe Night Market': '六合夜市' } },
  dragontiger: { at: '龍虎塔 Dragon and Tiger Pagodas Kaohsiung', sights: { Spring: '春秋閣 Spring and Autumn Pavilions Kaohsiung' } },
  foguangshan: { at: '佛光山佛陀紀念館 Fo Guang Shan Buddha Museum', sights: { 'The Big': '佛光山佛陀紀念館 Buddha Museum', Temple: '佛光山 Fo Guang Shan Monastery' } },
  tainan: { at: '台南 安平古堡 Anping Old Fort', sights: { 'Anping Old': '安平古堡 Anping Old Fort', 'Anping Tree': '安平樹屋 Anping Tree House', Chihkan: '赤崁樓 Chihkan Tower', Breakfast: '台南 牛肉湯 beef soup' } },
  alishan: { at: '阿里山國家森林遊樂區 Alishan National Forest', sights: { Sunrise: '祝山觀日平台 Zhushan Alishan', Giant: '阿里山巨木群棧道 Giant Tree Trail', Cherry: '阿里山 沼平公園 Zhaoping Park' }, eat: { Fenqihu: '奮起湖老街 Fenqihu' } },
  sunmoon: { at: '日月潭 Sun Moon Lake', sights: { 'By boat': '水社碼頭 Shuishe Pier', 'Ci’en': '慈恩塔 Ci’en Pagoda', 'The lakeside': '向山遊客中心 Xiangshan Visitor Center', 'Tea eggs': '阿嬤香菇茶葉蛋 玄光碼頭' }, eat: { 'Ita Thao': '伊達邵 Ita Thao' } },
  taichung: { at: '臺中國家歌劇院 National Taichung Theater', sights: { National: '臺中國家歌劇院 National Taichung Theater', Miyahara: '宮原眼科 Miyahara Taichung', Rainbow: '彩虹眷村 Rainbow Village Taichung', Fengjia: '逢甲夜市 Fengjia Night Market' }, eat: { 'Chun Shui Tang': '春水堂 四維創始店 台中', 'Yizhong Street': '一中街 台中' } },
  lukang: { at: '鹿港老街 Lukang Old Street', sights: { Longshan: '鹿港龍山寺 Lukang Longshan Temple', Tianhou: '鹿港天后宮 Lukang Tianhou Temple', 'Old Street': '鹿港老街 Lukang Old Street', Nine: '九曲巷 鹿港' } },
  hehuanshan: { at: '武嶺 合歡山 Wuling', sights: { Wuling: '武嶺 合歡山 Wuling', 'The main': '合歡山主峰登山口' }, eat: { Cingjing: '清境農場 Cingjing Farm' } },
  chimei: { at: '奇美博物館 Chimei Museum' },
  sicao: { at: '四草綠色隧道 Sicao Green Tunnel', sights: { Dazhong: '四草大眾廟' }, eat: { Anping: '安平老街 台南' } },
  qixingtan: { at: '七星潭 Qixingtan Beach Hualien', eat: { 'Dongdamen Night Market': '東大門夜市 花蓮' } },
  sanxiantai: { at: '三仙台 Sanxiantai', eat: { 'Chenggong harbour': '成功漁港 台東' } },
  jiaoxi: { at: '湯圍溝溫泉公園 Tangweigou Hot Spring Park Jiaoxi', sights: { Tangweigou: '湯圍溝溫泉公園 礁溪', 'The Forest': '礁溪溫泉公園 森林風呂', Wufengqi: '五峰旗瀑布 Wufengqi Waterfall', Xietian: '礁溪協天廟 Xietian Temple' } },
  baguashan: { at: '八卦山大佛 Baguashan Great Buddha', sights: { 'Changhua Roundhouse': '彰化扇形車庫 Changhua Roundhouse' }, eat: { 'A-Zhang Meatballs': '阿璋肉圓 彰化' } },
  shoushan: { at: '壽山國家自然公園 Shoushan National Nature Park', sights: { 'The lookout': '壽山情人觀景台 高雄' }, eat: { Hamasen: '哈瑪星 高雄' } },
  yuli: { at: '玉里車站 Yuli Station', sights: { 'The plate': '玉富自行車道 板塊交界', Yuli: '玉里麵', Chikeshan: '赤科山 玉里' }, eat: { 'Qiaotou stinky tofu': '橋頭臭豆腐 玉里' } },
  gaomei: { at: '高美濕地 Gaomei Wetlands', sights: { Sunset: '高美濕地木棧道' }, eat: { 'Wuqi Fishing Port': '梧棲漁港' } },
};
const A = {
  thsr: { name: 'T Express', by: 'Taiwan High Speed Rail', zh: '台灣高鐵 T Express', text: 'Book high-speed rail seats, pay, and walk through the gate with the ticket on your phone.', links: [play('tw.com.thsrc.texpress'), ios('468963664')] },
  tra: { name: 'Taiwan Railway e-booking', by: 'Taiwan Railway', zh: '台鐵e訂通', text: 'Tickets and times for every other train: Hualien, Taitung, Ruifang for Jiufen, and the Pingxi line.', links: [play('tw.gov.tra.twtraffic'), ios('1441617748')] },
  cwa: { name: 'Taiwan Weather', by: 'Central Weather Administration', zh: '中央氣象署 生活氣象', text: 'The official forecast, with typhoon and heavy-rain warnings. Check it before mountains, gorges and boats.', links: [play('org.cwb'), ios('439181175')] },
  metro: { name: 'Taipei Metro Go', by: 'Taipei Metro', zh: '台北捷運Go', text: 'Routes, fares and last trains on the Taipei MRT.', links: [play('tw.com.trtc.is.android05'), ios('997212021'), ['Metro website', 'https://english.metro.taipei/'], ['Taipei FunPASS', 'https://funpass.travel.taipei/?lang=en_US']] },
  taichung: { name: 'Fun in Taichung', by: 'Taichung City Government', zh: '大玩台中', text: 'Sights, food, cycling routes and transport around the city.', links: [play('com.csii.taichung'), ios('796773334')] },
  tainan: { name: 'Travel Tainan', by: 'Tainan City Government', zh: '旅行台南', text: 'Sights, food, places to stay and transport from the city’s tourism bureau.', links: [play('tw.com.sundance.app.tainan'), ios('598850627')] },
  kaohsiung: { name: 'Kaohsiung GO!', by: 'Kaohsiung Tourism Bureau', zh: '高雄GO！', text: 'Guides to sights, night markets and Michelin food, an AI helper in English, and stamps to collect as you explore.', links: [play('travel.kaohsiung.app'), ['iPhone app', 'https://apps.apple.com/tw/app/%E9%AB%98%E9%9B%84go/id6757413402'], ['Ask the Kaohsiung Bear', 'https://khh.travel/ai-service/']] },
  pingtung: { name: 'Pingtung GO', by: 'Pingtung County Government', zh: '屏東GO好玩', text: 'Live roads, parking and buses for the drive to Kenting. The app is in Chinese.', links: [play('com.lwh.pingtungtrafficroute'), ios('1217347943'), ['Pingtung travel site', 'https://www.i-pingtung.com/en']] },
  taitung: { name: 'Travel Taitung', by: 'Taitung County Government', zh: '旅行台東', text: 'Sights and themed routes, plus bus times and free parking spaces.', links: [play('com.taitung'), ['Taitung travel site', 'https://tour.taitung.gov.tw/en']] },
  alishan: { name: 'Alipedia', by: 'Forestry and Nature Conservation Agency', zh: '森遊阿里山', text: 'The forest park’s own guide: trail maps and navigation, with audio and pictures as you walk.', links: [play('com.omniguider.alishan'), ios('1491273055')] },
  palace: { name: 'National Palace Museum guide', by: 'National Palace Museum', zh: '故宮導覽', text: 'The museum’s own audio guide, on your phone.', links: [play('com.emct.npm'), ios('1623770384')] },
  youbike: { name: 'YouBike', by: 'the public bike-share', zh: 'YouBike微笑單車', text: 'Find and unlock public bikes in Taiwan’s cities.', links: [play('tw.com.youbike.plus'), ios('1483423095'), ['How it works', 'https://en.youbike.com.tw/']] },
};
export const all = A;
/** which official app to suggest at each place */
export const local = { taipei101: 'metro', cks: 'metro', longshan: 'metro', palace: 'palace', raohe: 'metro', yangmingshan: 'metro', tamsui: 'metro', jiufen: 'tra', pingxi: 'tra', taroko: 'tra', chishang: 'taitung', duoliang: 'taitung', kenting: 'pingtung', loveriver: 'kaohsiung', dragontiger: 'kaohsiung', foguangshan: 'kaohsiung', tainan: 'tainan', gaomei: 'taichung', sunmoon: 'thsr', yehliu: 'cwa', alishan: 'alishan', taichung: 'taichung', lukang: 'thsr', hehuanshan: 'cwa', chimei: 'tainan', sicao: 'tainan', qixingtan: 'tra', sanxiantai: 'taitung', jiaoxi: 'tra', baguashan: 'tra', shoushan: 'kaohsiung', yuli: 'tra' };
/** more official pages, by place */
const shuttle = ['Taiwan Tourist Shuttle buses', 'https://www.taiwantrip.com.tw/?language=en'];
export const more = { baguashan: [shuttle], jiaoxi: [shuttle], lukang: [shuttle], sanxiantai: [shuttle], yehliu: [shuttle], jiufen: [shuttle], sunmoon: [shuttle], alishan: [shuttle, ['Forest Railway tickets', 'https://afrts.forest.gov.tw/']], kenting: [shuttle], taroko: [['Hualien Travel', 'https://tour-hualien.hl.gov.tw/en/'], ['Trail and forest alerts', 'https://hike.taiwan.gov.tw/']], gaomei: [], foguangshan: [], loveriver: [['Kaohsiung Metro', 'https://www.krtc.com.tw/eng/']], dragontiger: [['Kaohsiung Metro', 'https://www.krtc.com.tw/eng/']] };
const stop = (name, zh, text, go) => `<b>${name}.</b> ${text}${go.map(([id, l]) => ` <button class="jump" data-go="${id}">${l}</button>`).join('')} <a class="map" href="${mapUrl(zh)}" target="_blank" rel="noopener">Map<span class="sr"> of ${name} station</span></a>`;
/** things on the map that are not places: the trains */
export const extras = {
  hsr: { name: 'High-speed rail', zh: '台灣高鐵', app: 'thsr', photos: ['hsr44', 'hsr3', 'train221', 'hsr27', 'hsr38', 'hsr33'], lead: 'Taipei to Kaohsiung down the west coast at up to 300 km/h. It turns the whole western side of the island into a day trip.',
    facts: [['Fastest run', 'About an hour and a half, Taipei to Zuoying (Kaohsiung).'], ['Line', 'About 350 km and 12 stations, Nangang to Zuoying. Open since 2007.'], ['Tickets', 'On sale 28 days ahead. Book early for the Early Bird discounts.']],
    heading: 'Where to get off', see: [stop('Taipei', '台北車站 Taipei Main Station', 'The MRT, the airport line and Taiwan Railway meet under one roof.', [['taipei101', 'Taipei 101']]), stop('Taoyuan', '高鐵桃園站', 'Change here for the airport MRT.', []), stop('Taichung', '高鐵台中站', 'Buses leave from the station for the lake.', [['taichung', 'Taichung'], ['sunmoon', 'Sun Moon Lake'], ['lukang', 'Lukang']]), stop('Chiayi', '高鐵嘉義站', 'Buses climb to the forest.', [['alishan', 'Alishan']]), stop('Tainan', '高鐵台南站', 'Well outside town. A Taiwan Railway shuttle train runs to the centre.', [['tainan', 'Tainan'], ['chimei', 'Chimei Museum']]), stop('Zuoying', '高鐵左營站', 'Kaohsiung’s stop, on the MRT.', [['loveriver', 'Love River'], ['shoushan', 'Monkey Mountain'], ['dragontiger', 'Dragon and Tiger'], ['foguangshan', 'Fo Guang Shan'], ['kenting', 'Kenting']])],
    tips: ['Visiting on a foreign passport? Price the THSR Pass against single tickets. It is only for short stays.', 'Non-reserved seats let you take any train that day, but can mean standing at weekends and holidays.', 'At Lunar New Year and long weekends, trains sell out weeks ahead.', 'EasyCard works on the metro and local trains, not for a reserved seat here.'],
    links: [['Book online', 'https://irs.thsrc.com.tw/IMINT/?locale=en'], ['THSR Pass for visitors', 'https://pass.thsrc.com.tw/oatsb2c/home.do?G=3'], ['Timetable and fares', 'https://en.thsrc.com.tw/ArticleContent/a3b630bb-1066-4352-a1ef-58c7b4e8ef7c'], ['Taiwan High Speed Rail', 'https://en.thsrc.com.tw/']] },
  tra: { name: 'Taiwan Railway', zh: '臺鐵', app: 'tra', photos: ['duoliang22', 'pingxi21', 'duoliang50', 'train210'], lead: 'The older line that goes everywhere the fast one doesn’t: right around the island, along the Pacific, and up into the coal valleys.',
    facts: [['Best ride', 'Hualien to Taitung and on to the south, between mountains and sea.'], ['Express trains', 'Need a reserved seat. The east coast sells out, so book ahead.'], ['Local trains', 'Just tap in and out with an EasyCard.']],
    heading: 'Where to get off', see: [stop('Ruifang', '瑞芳車站', 'For the hill towns.', [['jiufen', 'Jiufen'], ['pingxi', 'Pingxi line']]), stop('Jiaoxi', '礁溪車站', 'Hot springs, ten minutes’ walk away.', [['jiaoxi', 'Jiaoxi']]), stop('Xincheng', '新城太魯閣車站', 'The gate to the gorge.', [['taroko', 'Taroko']]), stop('Hualien', '花蓮車站', 'For the Pacific shore.', [['qixingtan', 'Qixingtan']]), stop('Yuli', '玉里車站', 'Noodles in the rift valley.', [['yuli', 'Yuli']]), stop('Chishang', '池上車站', 'Rice fields and bicycles.', [['chishang', 'Chishang']]), stop('Taitung', '台東車站', 'For the southern coast.', [['duoliang', 'Duoliang'], ['sanxiantai', 'Sanxiantai']]), stop('Changhua', '彰化車站', 'Back on the west coast, under the Buddha.', [['baguashan', 'Great Buddha'], ['lukang', 'Lukang']])],
    tips: ['Heading south from Taipei to Hualien, the sea is on the left.', 'Buy the station lunchbox. Pork chop, egg and rice, the same for generations.'],
    links: [['Times and tickets', 'https://www.railway.gov.tw/tra-tip-web/tip?lang=EN_US']] },
};

/** the Info page */
export const info = [
  { h: 'Before you fly', links: [['Arrival card', 'https://twac.immigration.gov.tw/', 'Fill it in online before you land.'], ['Taiwan Tourism Administration', 'https://eng.taiwan.net.tw/', 'The national tourism site, in English.'], ['Weather and typhoons', 'https://www.cwa.gov.tw/V8/E/', 'Forecasts and warnings from the national weather service.']], apps: ['cwa'] },
  { h: 'Getting around', apps: ['thsr', 'tra', 'metro', 'youbike'], links: [['Taiwan PASS', 'https://twpass.funpass.app/?lang=en_US', 'Rail, metro and shuttle buses on one ticket.'], ['Taiwan Tourist Shuttle', 'https://www.taiwantrip.com.tw/?language=en', 'Buses from stations to the famous sights.'], ['Alishan Forest Railway tickets', 'https://afrts.forest.gov.tw/', 'Book ahead for blossom season and weekends.']] },
  { h: 'Cities and sights', apps: ['alishan', 'palace', 'kaohsiung', 'tainan', 'taichung', 'pingtung', 'taitung'], links: [['Taipei', 'https://www.travel.taipei/en'], ['New Taipei', 'https://newtaipei.travel/en'], ['Hualien', 'https://tour-hualien.hl.gov.tw/en/']] },
  { h: 'In the mountains', links: [['Trail and forest alerts', 'https://hike.taiwan.gov.tw/', 'Closures and permits.'], ['Taroko National Park', 'https://www.taroko.gov.tw/en', 'Which roads and trails are open.'], ['Yangmingshan National Park', 'https://www.ymsnp.gov.tw/']] },
  { h: 'If you need help', phones: [['110', 'Police'], ['119', 'Ambulance and fire'], ['0800-011-765', 'Tourist hotline, free, 24 hours, in English']] },
];
