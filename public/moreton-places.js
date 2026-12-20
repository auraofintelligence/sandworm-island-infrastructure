// Approximate visitor map references, rounded to 0.001° (about 100 m).
// Coordinates © State of Queensland. Population centres and landforms use
// Queensland Place Names Gazetteer ref_no. Visitor features use the state's
// public tourist points and accommodation layers. Labels for whole zones
// represent a district only. No access, construction or fishing permission
// is implied. Check current park alerts, marine zoning and fisheries rules.
// https://parks.qld.gov.au/parks/gheebulum-kunungai-moreton-island/things-to-do
const spatial = 'https://spatial-gis.information.qld.gov.au/arcgis/rest/services/'
const gazetteer = id => spatial+'Location/QldPlaceNames/MapServer/1/query?where=ref_no%3D'+id+'&outFields=place_name,description,latitude_dd,longitude_dd&returnGeometry=false&f=html'
const visitor = id => spatial+'Structure/PhysicalInfrastructure/MapServer/60/'+id
const park = 'https://parks.qld.gov.au/parks/gheebulum-kunungai-moreton-island/'
const camp = place => park+'camping/'+place

export const moretonPlaces = [
  {name:'Bulwer',lon:153.370,lat:-27.079,group:'Residential',source:gazetteer(5168)},
  {name:'Cowan Cowan',lon:153.366,lat:-27.126,group:'Residential',source:gazetteer(8589)},
  {name:'Kooringal',lon:153.421,lat:-27.350,group:'Residential',source:gazetteer(18491)},

  {name:'Tangalooma',lon:153.373,lat:-27.179,group:'Tourism',source:spatial+'Economy/Tourism/MapServer/0/1361'},
  {name:'Five Hills lookout',lon:153.408,lat:-27.044,group:'Tourism',source:visitor(260)},
  {name:'Honeyeater Lake viewing platform',lon:153.434,lat:-27.097,group:'Tourism',source:visitor(90)},
  {name:'Mount Tempest lookout',lon:153.404,lat:-27.142,group:'Tourism',source:visitor(89)},
  {name:'The Desert',lon:153.375,lat:-27.193,group:'Tourism',source:gazetteer(33917)},
  {name:'Cape Moreton Lighthouse',lon:153.466,lat:-27.032,group:'Tourism',source:spatial+'Economy/Tourism/MapServer/1/297'},

  // Fishing markers refer to public areas where Queensland Parks lists
  // fishing as an activity. Coordinates identify land features, never a
  // permitted fishing spot or a navigational waypoint.
  {name:'North Point headland',lon:153.454,lat:-27.022,group:'Fishing',source:park+'attractions/north-point'}, // Gazetteer 24698
  {name:'Yellow Patch beachfront',lon:153.444,lat:-27.030,group:'Fishing',source:camp('yellow-patch-camping-zone')}, // Tourist points 1302

  // State tourist points 1301, 1303, 1304, 1307, 1308, 1305, 1309, 1310.
  {name:'North Point tent area',lon:153.451,lat:-27.027,group:'Camping',source:camp('north-point-tent-site-camping-area')},
  {name:'Comboyuro Point camping area',lon:153.364,lat:-27.066,group:'Camping',source:camp('comboyuro-point-camping-area')},
  {name:'Blue Lagoon camping area',lon:153.444,lat:-27.093,group:'Camping',source:camp('blue-lagoon-camping-area')},
  {name:'Ben-Ewa camping area',lon:153.368,lat:-27.149,group:'Camping',source:camp('ben-ewa-camping-area')},
  {name:'The Wrecks camping area',lon:153.371,lat:-27.163,group:'Camping',source:camp('the-wrecks-camping-area')},
  {name:'North-east camping zone',lon:153.435,lat:-27.125,group:'Camping',source:camp('north-east-camping-zone')},
  {name:'South-east camping zone',lon:153.419,lat:-27.203,group:'Camping',source:camp('south-east-camping-zone')},
  {name:'South-west camping zone',lon:153.389,lat:-27.258,group:'Camping',source:camp('south-west-camping-zone')},

  {name:'Cape Moreton',lon:153.467,lat:-27.028,group:'Landmarks',source:gazetteer(22813)},
  {name:'Blue Lagoon',lon:153.438,lat:-27.087,group:'Landmarks',source:gazetteer(3259)},
  {name:'Cowan Cowan Point',lon:153.362,lat:-27.136,group:'Landmarks',source:gazetteer(8591)},
  {name:'Tangalooma Point',lon:153.366,lat:-27.199,group:'Landmarks',source:gazetteer(33276)},
  {name:'Big Sandhills',lon:153.403,lat:-27.277,group:'Landmarks',source:gazetteer(2521)},
  {name:'Little Sandhills',lon:153.411,lat:-27.300,group:'Landmarks',source:gazetteer(19707)}
]
