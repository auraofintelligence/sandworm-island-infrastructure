// Based on or contains data provided by the State of Queensland 2026.
// © State of Queensland, 2026. Creative Commons Attribution 4.0 International
// https://creativecommons.org/licenses/by/4.0/
// Selected GWDB8250 bore reports, read 15 December 2026. Strata descriptions
// condensed, GDA94 coordinates rounded to six decimals. Locations matched
// against Queensland locality polygons rather than historical parish names.
// https://spatial-gis.information.qld.gov.au/arcgis/rest/services/InlandWaters/GroundAndSurfaceWaterMonitoring/MapServer/1
// https://spatial-gis.information.qld.gov.au/arcgis/rest/services/Boundaries/AdministrativeBoundaries/MapServer/2
//
// Depths are metres below local ground. depth = bottom of the last logged
// interval. firstRock = top of the first explicit rock description including
// weathered or mixed material. It excludes coffee rock and hard sand.
// null indicates the log did not establish such a contact. These observations
// do not establish rock strength, groundwater pressure or a continuous horizon.
const report='https://resources.information.qld.gov.au/groundwater/reports/borereport?gw_pub_borecard&p_rn='
export const boreRecords=[
 {rn:'169178',island:'Russell',lat:-27.661229,lon:153.379852,depth:52,firstRock:18,rock:'sandstone',
  strata:'Soil and sandy clay to 18 m. Sandstone to 25 m, siltstone to 36 m, then sandstone to 52 m.'},
 {rn:'169179',island:'Russell',lat:-27.658179,lon:153.374443,depth:45,firstRock:24,rock:'decomposed sandstone',
  strata:'Soil and clay to 24 m. Decomposed sandstone to 29 m, sandstone and ironstone to 41 m, then clay and siltstone.'},
 {rn:'142706',island:'Russell',lat:-27.660278,lon:153.367778,depth:40,firstRock:30,rock:'sandstone',
  strata:'Soil and clay to 30 m. Sandstone from 30 to 34 m, followed by coffee rock and quartz, then clay.'},
 {rn:'142705',island:'Russell',lat:-27.659444,lon:153.374444,depth:40,firstRock:null,rock:'',
  strata:'Soil and clay to 30 m. Coffee rock mixed with clay from 30 to 38 m, then clay to 40 m.'},
 {rn:'152172',island:'Russell',lat:-27.680746,lon:153.385327,depth:32,firstRock:null,rock:'',
  strata:'Sand and sandy clay to 16 m. Hard sand to 24 m, then clay to 32 m.'},
 {rn:'207199',island:'Russell',lat:-27.646866,lon:153.400551,depth:15.5,firstRock:null,rock:'',
  strata:'Clay through 15.5 m, with sandy clay from 6 to 8 m.'},
 {rn:'169412',island:'Macleay',lat:-27.624720,lon:153.362839,depth:43,firstRock:18,rock:'shale',
  strata:'Clay and gravel above shale at 18 m. Shale changes to sandstone at 38 m.'},
 {rn:'152403',island:'Macleay',lat:-27.620090,lon:153.369102,depth:36.4,firstRock:23,rock:'shale with sandstone',
  strata:'Soil and clay to 23 m. Shale with some sandstone to 30 m, then hard shale to 36.4 m.'},
 {rn:'124949',island:'Macleay',lat:-27.602742,lon:153.351157,depth:56,firstRock:18,rock:'sandstone',
  strata:'A sandstone layer from 18 to 19 m lies between clay layers. Sandstone with quartz resumes at 40 m.'},
 {rn:'124950',island:'Macleay',lat:-27.603484,lon:153.351220,depth:36,firstRock:null,rock:'',
  strata:'Soil to 6 m, clay to 13 m, then sand and clay to 36 m.'},
 {rn:'169271',island:'Lamb',lat:-27.625025,lon:153.374975,depth:49,firstRock:24,rock:'decomposed basalt',
  strata:'Soil, clay and sandy loam to 24 m. Variable basalt with water in several intervals. Firm basalt from 45 to 49 m.'},
 {rn:'169345',island:'Karragarra',lat:-27.636099,lon:153.363117,depth:36,firstRock:17,rock:'soft basalt',
  strata:'Soil, clay and loam to 17 m. Soft and decomposed basalt below, with water logged at 18–21 m and 28–34 m.'},
 {rn:'169947',island:'Karragarra',lat:-27.636271,lon:153.361107,depth:36,firstRock:24,rock:'soft basalt',
  strata:'Soil, clay and loam to 24 m. Soft basalt with water above and below a basalt interval at 28–32 m.'},
 {rn:'169948',island:'Karragarra',lat:-27.636869,lon:153.372757,depth:48,firstRock:18,rock:'soft basalt',
  strata:'Soil and clay to 18 m. Soft basalt to 44 m, then decomposed basalt with water to 48 m.'}
].map(item=>({...item,url:report+item.rn}))
