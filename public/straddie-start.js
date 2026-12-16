// Straddie Subway V11 · editable copies of the island starting map.
// The coordinates and depths are trial placements. Camp references and
// OpenStreetMap attribution are in beach-access.js and gumpi-geography.md.
export function straddieStart(){
 return {
   "version": 2,
   "title": "Straddie Subway V11",
   "active": 8,
   "dig": {
     "diameter": 5,
     "yield": 90,
     "all": true,
     "density": 1.6,
     "quartz": 99,
     "cutPower": 10,
     "prepPower": 5,
     "paving": 60
   },
   "view": {
     "turn": 0,
     "pitch": 0,
     "exag": 1,
     "sat": true,
     "speed": 1
   },
   "lines": [
     {
       "name": "Dunwich",
       "colour": "#37e5c0",
       "points": [
         {"lon":153.40324188917387,"lat":-27.493514633667417,"depth":25,"name":"One Mile","levelSet":true},
         {"lon":153.4053622588087,"lat":-27.491486991901187,"depth":19,"name":""},
         {"lon":153.40698315784144,"lat":-27.491704420611512,"depth":20,"name":"Yuli-Moopi"},
         {"lon":153.40835728069848,"lat":-27.492254923495544,"depth":20,"name":""},
         {"lon":153.40882551275502,"lat":-27.49395635163363,"depth":20,"name":""},
         {"lon":153.40781483242242,"lat":-27.49909524032603,"depth":22,"name":"Mallon Street Park & Ride"},
         {"lon":153.40639959865058,"lat":-27.501019073686162,"depth":22,"name":""},
         {"lon":153.4055497436906,"lat":-27.5019257377059,"depth":22,"name":"QUAMPI"},
         {"lon":153.4040392885919,"lat":-27.503171013423025,"depth":24,"name":""},
         {"lon":153.4021465760449,"lat":-27.503026166800634,"depth":25,"name":"Junner Street","levelSet":true},
         {"lon":153.40080638489354,"lat":-27.50194203966041,"depth":23,"name":""},
         {"lon":153.40060494690326,"lat":-27.499307181488675,"depth":22,"name":"Sandy Screen"},
         {"lon":153.40165829802987,"lat":-27.495533462458948,"depth":19,"name":""}
       ],
       "loop": true
     },
     {
       "name": "Flinders loop",
       "colour": "#ff805d",
       "points": [
         {"lon":153.43840613715554,"lat":-27.40125195314776,"depth":14,"name":"Amity Point · Campground"},
         {"lon":153.44077660306544,"lat":-27.395412647323806,"depth":14,"name":"Amity Village · Library"},
         {"lon":153.45385040539455,"lat":-27.392363861154017,"depth":14,"name":"Brig & Gore"},
         {"lon":153.46636602811833,"lat":-27.406015415644774,"depth":14,"name":"Flinders Beach Community"},
         {"lon":153.47957545449543,"lat":-27.414553070310358,"depth":14,"name":""},
         {"lon":153.4827,"lat":-27.41565,"depth":14,"name":"Flinders · West access"},
         {"lon":153.4891,"lat":-27.4185,"depth":14,"name":"Flinders · West camp"},
         {"lon":153.4926,"lat":-27.41973,"depth":14,"name":"Flinders · Central camp"},
         {"lon":153.49545,"lat":-27.42092,"depth":14,"name":"Flinders · East camp"},
         {"lon":153.50279784989505,"lat":-27.42300193985697,"depth":14,"name":""},
         {"lon":153.51546261825033,"lat":-27.423123138606595,"depth":14,"name":"Adder Rock"},
         {"lon":153.5213544912555,"lat":-27.426383339957173,"depth":14,"name":"Home Beach · Community Hall"},
         {"lon":153.53012670873514,"lat":-27.427004035901856,"depth":14,"name":"The Straddie Hotel"},
         {"lon":153.53606111491575,"lat":-27.427194791865475,"depth":14,"name":"Meegera Shops"},
         {"lon":153.5426298176208,"lat":-27.434496846386537,"depth":14,"name":"Point Lookout · Gorge Walk"},
         {"lon":153.4743467879132,"lat":-27.470380744243,"depth":14,"name":"Aranarawai Creek"},
         {"lon":153.44478584476292,"lat":-27.501161299177923,"depth":14,"name":"The Fairway · Straddie Golf Club"},
         {"lon":153.4314360137246,"lat":-27.519675818954745,"depth":14,"name":""},
         {"lon":153.42680443146295,"lat":-27.519483069226986,"depth":14,"name":"Dunwich Airport"},
         {"lon":153.4244262312465,"lat":-27.51735031041738,"depth":14,"name":""},
         {"lon":153.42920939306788,"lat":-27.493088796914375,"depth":14,"name":"Bummiera · Brown Lake Drive"},
         {"lon":153.4324395218196,"lat":-27.48308890183176,"depth":14,"name":""},
         {"lon":153.45306641864505,"lat":-27.451383195991262,"depth":14,"name":"Second Chance · Recycling Centre"}
       ],
       "loop": true
     },
     {
       "name": "Bummiera line",
       "colour": "#68adff",
       "points": [
         {"lon":153.42921031639446,"lat":-27.493088449135264,"depth":14,"name":"Bummiera · Brown Lake Drive"},
         {"lon":153.42904589129515,"lat":-27.493352505753503,"depth":14,"name":""},
         {"lon":153.41517456003726,"lat":-27.496819101164167,"depth":14,"name":"Illawong Crescent"},
         {"lon":153.41198949424327,"lat":-27.497862506471762,"depth":14,"name":"Rainbow Crescent"},
         {"lon":153.408217586046,"lat":-27.49850773746275,"depth":14,"name":""},
         {"lon":153.40782938274572,"lat":-27.49908420482513,"depth":14,"name":"Mallon Street Park & Ride"}
       ],
       "loop": false
     },
     {
       "name": "Airport line",
       "colour": "#ffd856",
       "points": [
         {"lon":153.42681035691768,"lat":-27.5194905775843,"depth":14,"name":"Dunwich Airport"},
         {"lon":153.42560830267385,"lat":-27.51888324431136,"depth":14,"name":""},
         {"lon":153.41362213665766,"lat":-27.503381049043817,"depth":14,"name":"Rainbow Crescent South"},
         {"lon":153.40774200528438,"lat":-27.499775238507475,"depth":14,"name":""},
         {"lon":153.4078221379441,"lat":-27.499098653220923,"depth":14,"name":"Mallon Street Park & Ride"}
       ],
       "loop": false
     },
     {
       "name": "North link",
       "colour": "#df8dff",
       "points": [
         {"lon":153.4069869667296,"lat":-27.49170449282927,"depth":14,"name":"Yuli-Moopi"},
         {"lon":153.40615277919878,"lat":-27.49131000058915,"depth":14,"name":""},
         {"lon":153.4167069363392,"lat":-27.479806167959946,"depth":14,"name":"Industry Court"},
         {"lon":153.42014535194923,"lat":-27.477449095552153,"depth":14,"name":"Myora Park"},
         {"lon":153.42526106452365,"lat":-27.468833573791766,"depth":14,"name":"Myora Springs"},
         {"lon":153.43314984819568,"lat":-27.46044241398899,"depth":14,"name":"Tidal Flats"},
         {"lon":153.44037762870124,"lat":-27.454395339248936,"depth":14,"name":"7-Mile"},
         {"lon":153.45280332906836,"lat":-27.451775301820728,"depth":14,"name":""},
         {"lon":153.45305451862694,"lat":-27.45138108902545,"depth":14,"name":"Second Chance · Recycling Centre"},
         {"lon":153.4654046646313,"lat":-27.436451168678577,"depth":14,"name":"East Coast Road"},
         {"lon":153.49977813761845,"lat":-27.441926655632194,"depth":14,"name":"Fishermans Junction"},
         {"lon":153.54133133697368,"lat":-27.437453224076474,"depth":14,"name":"Main Beach · Surf Club"}
       ],
       "loop": false
     },
     {
       "name": "Main Beach",
       "colour": "#9bea62",
       "points": [
         {"lon":153.54274337746227,"lat":-27.434477163977313,"depth":14,"name":"Point Lookout · Gorge Walk"},
         {"lon":153.52582313057098,"lat":-27.46170306594824,"depth":14,"name":""},
         {"lon":153.52030026550472,"lat":-27.474429948215082,"depth":14,"name":""},
         {"lon":153.51950704840723,"lat":-27.4762517155209,"depth":14,"name":"The Keyholes"},
         {"lon":153.51488553902675,"lat":-27.48674587647639,"depth":14,"name":"Paperbark Dunes"},
         {"lon":153.51027940182115,"lat":-27.497661560243426,"depth":14,"name":""},
         {"lon":153.5099960228206,"lat":-27.498383969268176,"depth":14,"name":"Eighteen Mile Swamp"},
         {"lon":153.5009484569338,"lat":-27.52294825923058,"depth":14,"name":""},
         {"lon":153.50053714928953,"lat":-27.524014654559014,"depth":14,"name":"Main Beach Causeway"},
         {"lon":153.4854850770876,"lat":-27.561802532220057,"depth":14,"name":""},
         {"lon":153.4789546,"lat":-27.5828381,"depth":14,"name":"Main · Track 1"},
         {"lon":153.476804,"lat":-27.5910282,"depth":14,"name":"Main · Tracks 2–3"},
         {"lon":153.475002,"lat":-27.5960013,"depth":14,"name":"Main · Campground"},
         {"lon":153.4692495,"lat":-27.6187691,"depth":14,"name":"Main · Tracks 4–5"},
         {"lon":153.4650432,"lat":-27.6362444,"depth":14,"name":"Main · Tracks 6–7"},
         {"lon":153.4627584,"lat":-27.6483198,"depth":14,"name":"Main · Track 8"},
         {"lon":153.4588553,"lat":-27.6657849,"depth":14,"name":"Main · Tracks 9–10"},
         {"lon":153.4571242,"lat":-27.6754154,"depth":14,"name":"Main · Track 11"},
         {"lon":153.4545644,"lat":-27.6910022,"depth":14,"name":"Main · Tracks 12–13"},
         {"lon":153.45359,"lat":-27.7006786,"depth":14,"name":"Main · Tracks 14–15"},
         {"lon":153.45265623336513,"lat":-27.70178606983128,"depth":14,"name":""},
         {"lon":153.4525299506326,"lat":-27.71255779124195,"depth":14,"name":""},
         {"lon":153.45055821936646,"lat":-27.71363622314175,"depth":14,"name":""},
         {"lon":153.44771305685077,"lat":-27.712017570727557,"depth":14,"name":""},
         {"lon":153.44257871281891,"lat":-27.578527599127167,"depth":14,"name":"Clear Water Reservoir"},
         {"lon":153.42728793627978,"lat":-27.51988800585457,"depth":14,"name":""},
         {"lon":153.42681203810147,"lat":-27.519486814642967,"depth":14,"name":"Dunwich Airport"}
       ],
       "loop": false
     },
     {
       "name": "Lookout Ridge",
       "colour": "#ff85bb",
       "points": [
         {"lon":153.51232755303909,"lat":-27.422725069754854,"depth":14,"name":"Adder Rock West · Beach Access"},
         {"lon":153.51604826310708,"lat":-27.42637783992766,"depth":14,"name":"Tramican Rise"},
         {"lon":153.51984122051837,"lat":-27.42964610797701,"depth":14,"name":"Donahue Corner"},
         {"lon":153.52413990354506,"lat":-27.431696785479843,"depth":14,"name":"Grant Track"},
         {"lon":153.52930554973037,"lat":-27.431728828301303,"depth":14,"name":"Nothling Heights"},
         {"lon":153.53631348911387,"lat":-27.430543279109482,"depth":14,"name":"Yarrong Ridge"},
         {"lon":153.53960071925616,"lat":-27.433170711264253,"depth":14,"name":"Lighthouse Hill"},
         {"lon":153.54274345471185,"lat":-27.434388300344015,"depth":14,"name":"Point Lookout · Gorge Walk"}
       ],
       "loop": false
     },
     {
       "name": "Four Beaches",
       "colour": "#e7ecff",
       "points": [
         {"lon":153.53013101913206,"lat":-27.42703327500975,"depth":14,"name":"The Straddie Hotel"},
         {"lon":153.53442487453566,"lat":-27.425099629216685,"depth":14,"name":"Cylinder East · Hopewell"},
         {"lon":153.53931326376434,"lat":-27.425392605851997,"depth":14,"name":"Whale Walk"},
         {"lon":153.5427263286519,"lat":-27.42845909433691,"depth":14,"name":"Frenchmans Beach"},
         {"lon":153.5427703675225,"lat":-27.43441628711374,"depth":14,"name":"Point Lookout · Gorge Walk"},
         {"lon":153.54147120168776,"lat":-27.437267925768065,"depth":14,"name":"Main Beach · Surf Club"}
       ],
       "loop": false
     },
     {
       "name": "Adder Rock link",
       "colour": "#ff4646",
       "points": [
         {"lon":153.51232755303909,"lat":-27.422725069754854,"depth":14,"name":"Adder Rock West · Beach Access"},
         {"lon":153.50843723425868,"lat":-27.43098175168211,"depth":14,"name":""},
         {"lon":153.5047979037867,"lat":-27.43616617986899,"depth":14,"name":""},
         {"lon":153.49977813761845,"lat":-27.441926655632194,"depth":14,"name":"Fishermans Junction"}
       ],
       "loop": false
     }
   ]
 }
}

// Current reference for the ferry map, Studio and yard. Always return an editable copy.
export function gumpiLoop(){return straddieStart().lines.find(line=>line.name==='Dunwich')}

// Apply only the old defaults in working copies. Keep personalised labels,
// the archived V11 file and all stations, bends and platform levels intact.
export function islandLabels(project){
 for(const line of project.lines){
   const has=name=>line.points.some(p=>p.name===name);
   if(line.name==='Mallon north'&&has('Bummiera · Brown Lake Drive'))line.name='Bummiera line';
   if(line.name==='Mallon south'&&has('Dunwich Airport'))line.name='Airport line';
   if(line.name==='Lookout inland'&&has('Yarrong Ridge'))line.name='Lookout Ridge';
   if(line.name==='Lookout coast'&&has('Whale Walk'))line.name='Four Beaches';
   for(const p of line.points){
     // Keep the same transfer name on both platforms at each landmark.
     if(p.name==='Point Lookout Hotel'&&Math.abs(p.lon-153.53013)<.002&&Math.abs(p.lat+27.42702)<.002)
       p.name='The Straddie Hotel';
     if(p.name==='South Gorge · Surf Club'&&Math.abs(p.lon-153.5414)<.002&&Math.abs(p.lat+27.43736)<.002)
       p.name='Main Beach · Surf Club';
     if(p.name==='Brown Lake Walk'&&Math.abs(p.lon-153.413622)<.00001&&Math.abs(p.lat+27.503381)<.00001)
       p.name='Rainbow Crescent South'
   }
 }
 return project
}
