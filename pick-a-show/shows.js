// Every show on the site lives here. To add one, copy a row.
//
// Columns: name, Deezer artist id, Deezer photo hash, dates (local time; no time = not announced),
//          venue key, styles, big act?, lowest resale price seen in USD (null = unknown), support, tour, ticket page,
//          price note (only when one ticket covers every date)
//
// Dates come from venue and listing pages, prices from resale trackers, both read on CHECKED.
// Shows drop off the site by themselves once their last date has passed.

const CHECKED = '2026-12-23';

const VENUES = {
  nats:   { name: 'Nationals Park',              place: 'Navy Yard, DC',       kind: 'Stadium',      out: true },
  mt:     { name: 'M&T Bank Stadium',            place: 'Baltimore, MD',       kind: 'Stadium',      out: true },
  rfk:    { name: 'RFK Festival Grounds',        place: 'Washington, DC',      kind: 'Festival',     out: true },
  mpp:    { name: 'Merriweather Post Pavilion',  place: 'Columbia, MD',        kind: 'Amphitheater', out: true },
  jll:    { name: 'Jiffy Lube Live',             place: 'Bristow, VA',         kind: 'Amphitheater', out: true },
  wolf:   { name: 'Wolf Trap',                   place: 'Vienna, VA',          kind: 'Amphitheater', out: true },
  cap:    { name: 'Capital One Arena',           place: 'Chinatown, DC',       kind: 'Arena' },
  cfg:    { name: 'CFG Bank Arena',              place: 'Baltimore, MD',       kind: 'Arena' },
  eagle:  { name: 'EagleBank Arena',             place: 'Fairfax, VA',         kind: 'Arena' },
  anthem: { name: 'The Anthem',                  place: 'The Wharf, DC',       kind: 'Music hall' },
  mgm:    { name: 'MGM National Harbor',         place: 'Oxon Hill, MD',       kind: 'Theater' },
  dar:    { name: 'DAR Constitution Hall',       place: 'Washington, DC',      kind: 'Theater' }
};

const jb = s => 'https://www.jambase.com/show/' + s;
const c50 = s => 'https://concerts50.com/show/' + s;
const nats = s => 'https://www.mlb.com/nationals/tickets/concerts/' + s;
const wt = s => 'https://www.wolftrap.org/show/27filene/' + s + '/';

const SHOWS = [
  // Stadiums and festivals
  ['U2', 163, '2a13256599a2420233433ee13f77d4be', ['2027-08-20T19:30', '2027-08-22'], 'mt', 'rock throwback', 1, 119, '', 'The Greatest Show on Earth World Tour', 'https://www.u2.com/blogs/news/new-shows-in-baltimore-and-chicago'],
  ['Zach Bryan', 71855892, '552d448a0c2cb72f40c3de3a384949bd', ['2027-05-18'], 'mt', 'country', 1, 368, 'John Fogerty, Fey Fili', '', 'https://www.baltimoreravens.com/news/global-music-star-zach-bryan-announces-2027-young-manhood-and-other-donatable-organs-tour'],
  ['Stray Kids', 13923487, '5cba9e96cd7a44955d47ff3d7eb16ef3', ['2027-06-22'], 'mt', 'pop', 1, 259, '', 'Run It World Tour', 'https://www.wbaltv.com/article/k-pop-stray-kids-baltimore-m-t-bank-stadium-2027/74375872'],
  ['Bon Jovi', 637, '3ebdb0ff80286da236109a0fc79d0cb5', ['2027-07-17T18:00'], 'nats', 'rock throwback', 1, 141, '', 'Forever Tour', nats('bon-jovi')],
  ['Slipknot', 117, 'd1a3db36015dd98615f42a5441dcf2f5', ['2027-07-16T18:30'], 'nats', 'rock', 1, 80, '', '(sic)est Stadium Tour', nats('slipknot')],
  ['Fall Out Boy', 404, '981d802fcf018a2ca52bddcb1d4a739a', ['2027-07-18T17:30'], 'nats', 'rock throwback', 1, 101, 'The Offspring, Good Charlotte, The Story So Far', 'Twilight of the Punks Tour', nats('fall-out-boy')],
  ['Forrest Frank', 51554562, '2b9a2c46147a657c1028ac4c69f43e23', ['2027-06-18T19:00'], 'nats', 'pop', 1, 105, 'Phil Wickham, Lecrae', 'The Jesus Generation World Tour', nats('forrest-frank')],
  ['Vans Warped Tour', 0, '', ['2027-06-19T12:00', '2027-06-20T12:00'], 'rfk', 'rock throwback', 1, 150, '', 'Two-day festival, lineup still to come', 'https://www.vanswarpedtourdc.com/', 'Official starting price. One ticket covers both days.'],
  ['Project GLOW', 0, '', ['2027-06-05T13:00', '2027-06-06T13:00'], 'rfk', 'dance', 1, 164, '', 'Two-day electronic festival', 'https://projectglowfest.com/'],

  // Merriweather, Jiffy Lube Live, Wolf Trap
  ['A Fest Called Soul', 5478691, 'c3bd3ca88d4e029f5d07263442f15e86', ['2027-06-05T13:00', '2027-06-06T13:00'], 'mpp', 'soul', 1, 192, 'Ari Lennox, Kem, Robert Glasper and more', 'Two-day festival', 'https://www.jambase.com/festival/a-fest-called-soul-2027'],
  ['Lizzy McAlpine', 14157839, '5337742c9d803925eacdb5c0ec77269d', ['2027-06-25T19:00'], 'mpp', 'pop', 1, 74, 'Searows, Post Animal', 'The Over Country Tour', jb('lizzy-mcalpine-merriweather-post-pavilion-20270625')],
  ['Matchbox Twenty', 2133, '417ebd8815d22f190ffa4b9082297de1', ['2027-07-16T19:30'], 'mpp', 'rock throwback', 1, 62, 'David Gray', '30', jb('matchbox-twenty-merriweather-post-pavilion-20270716')],
  ['Third Eye Blind & 311', 2473, '3701937877f1cdacf055b4a409f064aa', ['2027-07-17T18:15'], 'mpp', 'rock throwback', 1, 49, 'Saves the Day', '', jb('third-eye-blind-merriweather-post-pavilion-20270717')],
  ['Greta Van Fleet', 5674606, '06db73a10aa714ae6a0ed2787d0a3c38', ['2027-07-21T19:00'], 'mpp', 'rock', 1, 59, 'Portugal. The Man, Friko', 'Into the Beginning', jb('greta-van-fleet-merriweather-post-pavilion-20270721')],
  ['Riley Green', 4893551, '432eda6fc1dcf5d3643d52130c5717bd', ['2027-07-22T19:00'], 'mpp', 'country', 1, 93, 'Muscadine Bloodline, Jake Worthington, Hannah McFarland', "That's Just Me Tour", jb('riley-green-merriweather-post-pavilion-20270722')],
  ['Leon Bridges', 7420680, '4d592c0cb6d986e174a48eb5e6904396', ['2027-07-23T19:00'], 'mpp', 'soul', 1, 73, 'Kokoroko', 'The Happiness Anytime Tour', jb('leon-bridges-merriweather-post-pavilion-20270723')],
  ['Fontaines D.C.', 14175163, 'ee622eb8af3748a4e56c53c20f99a651', ['2027-09-30T19:30'], 'mpp', 'rock', 1, 55, 'Iceage', '', jb('fontaines-d-c-merriweather-post-pavilion-20270930')],
  ['Kings of Leon', 385, '089f90b8948aaeebf36d31997caea516', ['2027-05-08T19:30'], 'jll', 'rock', 1, 67, 'Band of Horses', '', jb('kings-of-leon-jiffy-lube-live-20270508')],
  ['Megadeth', 3487, 'cff12b4ef973a62d886d69bf056941ec', ['2027-06-08T19:00'], 'jll', 'rock throwback', 1, 43, 'Anthrax, Kerry King', 'Vaccination of the Nations Tour', jb('megadeth-jiffy-lube-live-20270608')],
  ['Deftones', 535, 'a4fab59f82dc48f2c636ce8497282e67', ['2027-06-12T19:00'], 'jll', 'rock', 1, 94, 'Knocked Loose, julie', 'North American Tour 2027', jb('deftones-jiffy-lube-live-20270612')],
  ['Stick Figure', 393920, '05a3b21f9534aca5ea1954b208470013', ['2027-06-24T18:30'], 'jll', 'rock', 1, 41, 'The Elovaters, Harry Mack', 'Enjoy the Ride Tour', jb('stick-figure-jiffy-lube-live-20270624')],
  ['Creed', 1783, 'eacd66907d224c44595227e898171669', ['2027-07-10T19:00'], 'jll', 'rock throwback', 1, 84, 'Shinedown, Return to Dust', 'The One Tour', jb('creed-jiffy-lube-live-20270710')],
  ['Bonnie Raitt', 199, '27b9db3be31b77737029586cf3e1dfa5', ['2027-06-12T19:30', '2027-06-13T19:30'], 'wolf', 'rock country throwback', 1, 108, 'Bruce Hornsby & The Noisemakers', 'The Tide Will Rise Tour', wt('061227')],
  ['Earth, Wind & Fire', 248, '0be4c99a97b1073be467961c5d02acc6', ['2027-06-22T20:00'], 'wolf', 'soul throwback', 1, 210, '', '', wt('062227')],
  ['Jason Isbell & Drive-By Truckers', 392900, 'a907a58b3e4d103f2d8163907232b951', ['2027-07-27T19:30'], 'wolf', 'country rock', 1, 103, '', 'Summer of Joy', wt('072727')],
  ['The Legend of Zelda in Concert', 4651125, 'b28cfbb060c71e2d8f7bc64ed11de60f', ['2027-07-30T20:00', '2027-07-31T14:00', '2027-07-31T20:00', '2027-08-01T19:30'], 'wolf', 'orchestra', 0, 91, 'National Symphony Orchestra', '40th Anniversary Concert', wt('073027')],
  ['Yacht Rock Revue', 412842, 'bd306b70889153e7e1295197eebd1edd', ['2027-08-08T20:00'], 'wolf', 'rock throwback', 0, 111, '', "You're Welcome: The 20th Anniversary Tour", wt('080827')],
  ['Mary Chapin Carpenter', 8237, '92f6973991381eb99213ad8f7fdb7fc8', ['2027-08-28T19:30'], 'wolf', 'country throwback', 0, 108, 'Mavis Staples', '', wt('082827')],

  // Capital One Arena
  ['Fantasia & Anthony Hamilton', 282428, 'af6401129d4278196a9e3838b651c599', ['2027-02-05T20:00'], 'cap', 'soul', 1, 103, 'October London', 'The Love of Soul Tour', jb('fantasia-capital-one-arena-20270205')],
  ['Karan Aujla', 6555107, 'a91a1d5ea91e85e4f0966569b50e8d6a', ['2027-02-06T20:00'], 'cap', 'pop', 1, 93, 'Ikky', '', jb('karan-aujla-capital-one-arena-20270206')],
  ['Feid', 1166311, 'e629c93e03b3c225d8d52a42bae71537', ['2027-02-25T20:00'], 'cap', 'latin', 1, 81, '', 'Ferxxo: The Green Star Tour', jb('feid-capital-one-arena-20270225')],
  ['Gracie Abrams', 64874492, '8e20445d55cd9b577359d57cf914f01f', ['2027-03-04T20:00', '2027-03-05T20:00'], 'cap', 'pop', 1, 79, 'Bella Kay', 'The Look at My Life Tour', jb('gracie-abrams-capital-one-arena-20270304')],
  ['Boosie Badazz', 5857184, '148a91ee633bbea22b985f3dfd440e12', ['2027-03-07T19:00'], 'cap', 'soul throwback', 1, 98, 'Webbie, Juvenile, Ying Yang Twins and more', 'Lituation Tour', jb('boosie-badazz-capital-one-arena-20270307')],
  ['Nickelback', 338, '1df489757fec41bff96adf2ad588b301', ['2027-03-08T18:30'], 'cap', 'rock throwback', 1, 81, 'Don Broco, The Props', 'Everything Under the Sun Tour', jb('nickelback-capital-one-arena-20270308')],
  ['Def Leppard & Goo Goo Dolls', 2557, '3bdeca50c4e450cf6e5c5ae0aa4f7a2a', ['2027-03-21T19:00'], 'cap', 'rock throwback', 1, 73, 'The Struts', '', jb('def-leppard-capital-one-arena-20270321')],
  ['Jhené Aiko', 3841221, '9c336a353852d62e2664f2df3461b052', ['2027-04-01T19:30'], 'cap', 'soul', 1, 103, 'H.E.R., Swae Lee, Karri', 'Ark to Agartha', jb('jhene-aiko-capital-one-arena-20270401')],

  // CFG Bank Arena
  ['Andrea Bocelli', 3201, '5cf85899fe97765586903022dcce83f9', ['2027-01-31T20:00'], 'cfg', 'orchestra', 1, 189, '', '', jb('andrea-bocelli-cfg-bank-arena-20270131')],
  ['Don Omar', 725, '3edb52cebe741e547363a093e26d4655', ['2027-03-04T20:00'], 'cfg', 'latin throwback', 1, 94, '', '', jb('don-omar-cfg-bank-arena-20270304')],
  ['Staind', 373, 'a4e24fa82ff791dda9ab04d143eaa74b', ['2027-03-06T18:00'], 'cfg', 'rock throwback', 1, 71, 'Seether, Hoobastank, Hinder', '', jb('staind-cfg-bank-arena-20270306')],
  ['Phoebe Bridgers', 1058631, 'aaf9a93b5b4dc7a2368d375201cc58e1', ['2027-03-10T19:30'], 'cfg', 'pop rock', 1, 186, 'Paper Wings', '', jb('phoebe-bridgers-cfg-bank-arena-20270310')],
  ['Calvin Harris', 12178, 'a53031d02dc2f8a8eb15d117c015d5eb', ['2027-04-02T20:00'], 'cfg', 'dance', 1, 282, '', '', jb('calvin-harris-cfg-bank-arena-20270402')],
  ['Niall Horan', 4794264, '36a047a6cea9461ada0df8614d0836c7', ['2027-04-08T19:30'], 'cfg', 'pop', 1, 60, 'Cameron Whitcomb', '', jb('niall-horan-cfg-bank-arena-20270408')],
  ['Ricardo Arjona', 4938, '4ff71d30568b8a8f54a7ddea95aa989d', ['2027-04-11T20:00'], 'cfg', 'latin', 1, 112, '', '', jb('ricardo-arjona-cfg-bank-arena-20270411')],
  ['Cleo Sol', 1428258, '0e53f2c3052ee54706b94479773f499e', ['2027-04-16T20:00'], 'cfg', 'soul', 1, 62, '', '', jb('cleo-sol-cfg-bank-arena-20270416')],
  ['Alex Warren', 541784, 'b96d7cd60a70c9bce8ee8cb28eefb949', ['2027-05-07T19:30'], 'cfg', 'pop', 1, 75, 'Faouzia', '', jb('alex-warren-cfg-bank-arena-20270507')],
  ['KPop Demon Hunters', 330311461, '02cd2e0137770b59698988a0d6d87625', ['2027-06-05T14:00', '2027-06-05T19:30'], 'cfg', 'pop', 1, 198, '', 'Golden World Tour', 'https://www.axs.com/events/1704185/kpop-demon-hunters-tickets'],
  ['All Time Low', 13191, '6257070499d92654aa6631feac7d619e', ['2027-08-14T19:00'], 'cfg', 'rock throwback', 1, 71, 'The Starting Line, We the Kings', '', jb('all-time-low-cfg-bank-arena-20270814')],
  ['Hilary Duff', 525, 'dd90ef6f305c282ac3197c57dc7305f8', ['2027-10-06T19:30'], 'cfg', 'pop throwback', 1, 68, 'Dashboard Confessional', '', jb('hilary-duff-cfg-bank-arena-20271006')],

  // EagleBank Arena
  ['TobyMac', 2447, '44babf21fea85770f31e985d2af16471', ['2027-02-19T19:00', '2027-02-20T19:00'], 'eagle', 'pop', 0, 31, 'Jeremy Camp, Seph Schlueter, Katy Nichole', 'Hits Deep Tour', jb('tobymac-eaglebank-arena-20270219')],
  ['Morat', 7327640, '98d8836cb131fb50bc733ff2b3328497', ['2027-04-03T20:00'], 'eagle', 'latin', 1, 58, '', 'YEM World Tour', jb('morat-eaglebank-arena-20270403')],
  ['Crowder', 4652271, 'b5c23c9f4a7395d5d0643f818cf9ef57', ['2027-04-25T19:00'], 'eagle', 'country', 0, 35, 'Passion, Louie Giglio, SEU Worship', 'Grace & Glory Tour', jb('crowder-eaglebank-arena-20270425')],
  ['Yuri & Lucero', 100731, '9a57ecd0fc83f32258eb0366358390b5', ['2027-05-08T20:00'], 'eagle', 'latin throwback', 0, 102, '', 'Entre Amigas Tour', jb('yuri-eaglebank-arena-20270508')],
  ['Gilberto Santa Rosa', 2314, '8311bbe870a31ddb4ef681c832f3b3a7', ['2027-12-11T20:00'], 'eagle', 'latin throwback', 0, 86, '', 'La Media Vuelta Tour', jb('gilberto-santa-rosa-eaglebank-arena-20271211')],

  // MGM National Harbor
  ['Keith Sweat', 6326, 'b229376d3f190448f869c96c473e9b92', ['2027-01-22T20:00'], 'mgm', 'soul throwback', 0, 100, 'Dave Hollister', '', jb('keith-sweat-the-theater-at-mgm-national-harbor-20270122')],
  ['Xscape', 2379, 'fcc06cb0ed8c07c725d6fd9482f434b8', ['2027-02-05T20:00'], 'mgm', 'soul throwback', 0, 94, 'Eric Benét', 'The Xscape Room Tour', jb('xscape-the-theater-at-mgm-national-harbor-20270205')],
  ['Boyz II Men', 799, 'ef80969d0d37a7ed4d2dd2d45d59941b', ['2027-02-11T20:00', '2027-02-12T20:00', '2027-02-13T20:00'], 'mgm', 'soul throwback', 1, 105, '', '', jb('boyz-ii-men-the-theater-at-mgm-national-harbor-20270212')],
  ['Lea Michele & Aaron Tveit', 329863, 'cbdf4b35ca461551bb20e2e76f324dd2', ['2027-02-28T20:00'], 'mgm', 'pop', 0, 98, '', 'Live in Concert', jb('lea-michele-the-theater-at-mgm-national-harbor-20270228')],
  ['ZAYN', 9761322, '1789e943d6bc7ee4a6efe32233d1a90b', ['2027-03-04T20:00', '2027-03-05T20:00'], 'mgm', 'pop soul', 1, 116, '', 'Konnakol Live', jb('zayn-the-theater-at-mgm-national-harbor-20270304')],
  ['Lucky Daye', 10318770, '4e4a568cc1c48d828176b868a64b2da0', ['2027-03-12T20:00'], 'mgm', 'soul', 0, 71, '', 'The Aloud! Tour', jb('lucky-daye-the-theater-at-mgm-national-harbor-20270312')],
  ['Tank', 12999, '8ede1cc8cb87b34036d42f790da54fd7', ['2027-03-21T20:00'], 'mgm', 'soul throwback', 0, 71, 'Eric Bellinger', 'The Experience Tour', jb('tank-the-theater-at-mgm-national-harbor-20270321')],
  ['Yuridia', 274393, '148596c2e069a8693502833237696b8e', ['2027-03-28T20:00'], 'mgm', 'latin', 0, 58, '', 'Cartas Sobre la Mesa Tour', jb('yuridia-the-theater-at-mgm-national-harbor-20270328')],
  ['BeBe & CeCe Winans', 242636, 'd6557b2ec81da69790476f0e6d9b88eb', ['2027-04-09T20:00'], 'mgm', 'soul throwback', 0, 112, '', 'The Encore', jb('bebe-cece-winans-the-theater-at-mgm-national-harbor-20270409')],
  ['Cazzu', 12268072, 'd4cb1c4b1f2524bbf40b0fa98c77e055', ['2027-05-24T20:00'], 'mgm', 'latin', 0, 88, '', '', jb('cazzu-the-theater-at-mgm-national-harbor-20270524')],
  ['Russell Dickerson', 8643164, '034bb444fffbc7b381c55caa08e78474', ['2027-06-17T20:00'], 'mgm', 'country', 0, 97, '', 'Summer Smackdown Tour', jb('russell-dickerson-the-theater-at-mgm-national-harbor-20270617')],

  // DAR Constitution Hall
  ['Stephanie Mills & The Whispers', 9991, 'f2b99526fcee94a31af88dfb7e4fef03', ['2027-02-13T20:00'], 'dar', 'soul throwback', 0, 135, '', '', c50('stephanie-mills-in-washington-tickets-feb-13-2027')],
  ['Pablo Alborán', 712271, 'efe3cc329ccadc6035eabb2efd418db4', ['2027-02-14T20:00'], 'dar', 'latin', 0, 69, '', 'Global Tour KM0', c50('pablo-alboran-in-washington-tickets-feb-14-2027')],
  ['Keyshia Cole', 2656, 'c4890fb07051b59ef43964fa3872ec43', ['2027-02-19T20:00'], 'dar', 'soul throwback', 1, 102, '', 'The Love Like This Tour', c50('keyshia-cole-in-washington-tickets-feb-19-2027')],
  ['Ebi', 106083, '03c53ba28b1072c1264a6e336bab96a7', ['2027-03-06T20:00'], 'dar', 'pop throwback', 0, 129, '', '', c50('ebi-in-washington-tickets-mar-06-2027')],
  ['Jay Wheeler', 1074021, '0393a122f047131407b052824dbb2b8f', ['2027-03-18T20:00'], 'dar', 'latin', 0, 96, '', 'LVF Tour', c50('jay-wheeler-in-washington-tickets-mar-18-2027')],
  ['8Ball & MJG', 264179, '17643d7f77754d0d33c7bb49c7f35d05', ['2027-04-10T20:00'], 'dar', 'soul throwback', 0, 134, 'Bun B, The Renaissance Orchestra', '', c50('8ball-mjg-in-washington-tickets-apr-10-2027')],
  ['Distant Worlds: Music from Final Fantasy', 0, '', ['2027-12-11T20:00'], 'dar', 'orchestra', 0, 158, '', '', c50('distant-worlds-music-from-final-fantasy-in-washington-tickets-dec-11-2027')],

  // The Anthem
  ['Ninajirachi', 12053242, 'c4dc2676b8b1aa0c679d614deb66bcdf', ['2027-01-16T20:00'], 'anthem', 'dance', 0, 65, 'iKeda', 'I Love My Computer and It Loves Me Tour', jb('ninajirachi-the-anthem-20270116')],
  ['Stella Lefty', 181157207, '67cc073ca1341421e400f5f6d8a102f5', ['2027-01-23T20:00'], 'anthem', 'pop country', 0, 38, '', 'Long Way Home Tour', jb('stella-lefty-the-anthem-20270123')],
  ['Grace Potter', 407361, '15ce3ebdecbb73d10c8078198b2d8ae5', ['2027-01-30T19:30'], 'anthem', 'rock', 0, 95, 'Pokey LaFarge', '', jb('grace-potter-the-anthem-20270130')],
  ['Alan Walker', 4999707, '79d384488d390e65a6c27a95c431627e', ['2027-02-06T20:00'], 'anthem', 'dance', 1, 79, 'TELYKast', '', jb('alan-walker-the-anthem-20270206')],
  ['Greensky Bluegrass', 398004, '9fe64bea59159a30a07a3871b8205da2', ['2027-02-13T19:00'], 'anthem', 'country', 0, 75, 'Clay Street Unit', '', jb('greensky-bluegrass-the-anthem-20270213')],
  ['FLO', 168790157, '518c19df4af9e9eeeb27389361a1b434', ['2027-02-17T19:30'], 'anthem', 'soul pop', 0, 72, '', 'Therapy at the Club Tour', jb('flo-the-anthem-20270217')],
  ['2hollis', 110333102, 'c1f95fb1a1767fda0d7fd7ed8b4cea70', ['2027-02-18T20:00'], 'anthem', 'dance pop', 0, 88, 'Lucy Bedroque, Conceal', 'The Pirouette Tour', jb('2hollis-the-anthem-20270218')],
  ['CHVRCHES', 4052518, '9136348db47351619a1627c74a7244c8', ['2027-02-19T20:00'], 'anthem', 'pop dance', 1, 63, '', '', jb('chvrches-the-anthem-20270219')],
  ['Remi Wolf', 14425359, '792a707ae07ad4ce238285400a0530a1', ['2027-02-23T19:30', '2027-02-24T19:30'], 'anthem', 'pop', 0, 114, 'Emma Ogier', 'The Mud Tour', jb('remi-wolf-the-anthem-20270223')],
  ['Rhiannon Giddens', 4625888, 'bbd9702920fae1ffdb7ed8b147ee9a17', ['2027-02-28T19:00'], 'anthem', 'country', 0, 73, '', '', jb('rhiannon-giddens-the-anthem-20270228')],
  ['NEEDTOBREATHE', 64337, '43594c86da46413ecc495aa5deba855c', ['2027-03-06T19:00'], 'anthem', 'rock country', 0, 91, 'Drew Holcomb', 'The Long Surrender Tour', jb('needtobreathe-the-anthem-20270306')],
  ['Lake Street Dive', 567146, '1689955353ccd106e4a9a19ec2b2ce42', ['2027-03-07T19:00'], 'anthem', 'soul pop', 0, 95, 'Snacktime', 'What About Flamingos? Tour', jb('lake-street-dive-the-anthem-20270307')],
  ['Ashe', 1267252, 'b832f74c1201fc648b59111465774a7d', ['2027-03-19T20:00'], 'anthem', 'pop', 0, 94, 'Claire Rosinkranz', 'The Girl of Your Dreams Tour', jb('ashe-the-anthem-20270319')],
  ['Dashboard Confessional', 1349, '29ccc7640eaf6189ca9685e048e3742d', ['2027-03-20T20:00'], 'anthem', 'rock throwback', 0, 62, '', 'Unplugged 25th Anniversary', jb('dashboard-confessional-the-anthem-20270320')],
  ['Fonseca', 243761, 'c7f2ad1d4f859dbef7e4c3813dc10c5d', ['2027-03-21T19:00'], 'anthem', 'latin', 0, 87, '', 'Antes Que el Tiempo Se Vaya Tour', jb('fonseca-the-anthem-20270321')],
  ['Interpol', 1652, 'ca11e5724bfd7be68c0db67ee474bc9f', ['2027-03-24T19:30'], 'anthem', 'rock throwback', 1, 95, 'Deafheaven', '', jb('interpol-the-anthem-20270324')],
  ['jigitz', 12063418, '85828e27e4072fd3947647d573c16ab6', ['2027-03-27T19:30'], 'anthem', 'dance', 0, 84, 'oskar med k', '', jb('jigitz-the-anthem-20270327')],
  ['Noga Erez', 11226070, '0f0e6a92e94d371e79817b6c6fc07af9', ['2027-04-04T19:00'], 'anthem', 'pop dance', 0, 64, '', 'Duck Season Tour', jb('noga-erez-the-anthem-20270404')],
  ['Lola Young', 9266850, 'a83cfb420ba83297330ddcf9c6cfccdc', ['2027-04-09T20:00'], 'anthem', 'pop soul', 1, 80, 'Sofia and the Antoinettes', 'Everything Begins', jb('lola-young-the-anthem-20270409')],
  ['Tove Lo', 4103977, '0e5945bfdd3a0c8a66a2bb758571b225', ['2027-04-24T20:00'], 'anthem', 'pop dance', 1, 76, 'Coco & Clair Clair', 'Estrus Tour', jb('tove-lo-the-anthem-20270424')],
  ['Tinashe', 345052, 'b79a955ffdaa96ee6a313185de52c570', ['2027-04-26T19:30'], 'anthem', 'soul pop', 0, 62, '', 'The Show Must Go On', jb('tinashe-the-anthem-20270426')],
  ['ADÉLA', 306607671, '4101eb12e685a7ea1979071c71011ced', ['2027-04-27T19:30'], 'anthem', 'pop', 0, 146, '', '', jb('adela-the-anthem-20270427')],
  ['Angine de Poitrine', 268295892, 'c21b44bc8beca51d3166caad74591b10', ['2027-05-02T20:00'], 'anthem', 'rock', 0, 99, '', '', jb('angine-de-poitrine-the-anthem-20270502')],
  ['Crowded House', 1194, '1f3674cdc90bfc1a2d01b91d281c445c', ['2027-05-10T19:30'], 'anthem', 'rock throwback', 1, 115, '', 'The Far Beyond Tour', jb('crowded-house-the-anthem-20270510')],
  ['BUNT.', 6741503, 'cfc1d848a84c7f7e12cebf0b39c03a21', ['2027-05-13T20:00'], 'anthem', 'dance', 0, 87, '', '', jb('bunt-the-anthem-20270513')],
  ['Carly Rae Jepsen', 1002521, 'da0d64480c889b5cc6bbf7e0acd37642', ['2027-05-14T19:30'], 'anthem', 'pop', 1, 190, 'Sarah Kinsley', 'Day and Night Tour', jb('carly-rae-jepsen-the-anthem-20270514')],
  ['Hermanos Gutiérrez', 4617291, '643760d26002cfd58a23195fc2928a18', ['2027-05-19T19:30'], 'anthem', 'latin', 0, 87, '', '', jb('hermanos-gutierrez-the-anthem-20270519')],
  ['Hum', 10736, '4f035d3e6f6605d4fe96f4603b2a288c', ['2027-05-21T20:00'], 'anthem', 'rock throwback', 0, 75, 'Pelican, The Life and Times', '', jb('hum-the-anthem-20270521')],
  ['Madness', 1825, '76c0cb14def12fece488487efd2de5eb', ['2027-05-23T19:00'], 'anthem', 'rock throwback', 0, 93, '', '', jb('madness-the-anthem-20270523')],
  ['FKJ', 4738512, '6b0868f02b5ae7dd35a0767f2afd2cdd', ['2027-06-07T19:30'], 'anthem', 'soul dance', 0, 73, '', 'Tyber Tour', jb('fkj-the-anthem-20270607')],
  ['Haute & Freddy', 269558792, '931b47a8ef9461263dca96e3755244d3', ['2027-06-11T20:00'], 'anthem', 'pop', 0, 64, '', 'Bigger Disgrace Tour', jb('haute-freddy-the-anthem-20270611')],
  ['Slayyyter', 50452132, '8f57c870d83e676aaecbbad6aec08acc', ['2027-06-13T20:00'], 'anthem', 'pop dance', 0, 294, 'The Dare', 'Wor$t Man in the World Tour', jb('slayyyter-the-anthem-20270613')],
  ['Sienna Spiro', 265272032, '6f778ffd11cb07365112baaa2047c254', ['2027-08-12T19:00'], 'anthem', 'pop soul', 0, 166, '', 'My House Tour', jb('sienna-spiro-the-anthem-20270812')]
].map(([name, deezer, photo, dates, venue, styles, big, price, support, tour, url, priceNote]) => ({
  id: name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  name, deezer, photo, dates, venue, styles: styles.split(' '), big: !!big, price, support, tour, url, priceNote, bundle: !!priceNote
}));
