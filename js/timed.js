// Ejercicios del catálogo de wger que se hacen por tiempo y no por repeticiones
// (isométricos, estiramientos, foam roller y cardio), con los segundos que se
// proponen al añadirlos. wger no trae este dato, por eso la lista está aquí.
const GROUPS=[
 [15,[1214,1847,1852]],
 [20,[31,56,804,1693,1704,1808]],
 [30,[57,297,580,1018,1019,1027,1230,1231,1232,1233,1239,1393,1394,1400,1430,1450,1451,1452,1577,1590,1680,1710,1711,1712,1713,1810,1835,1841,1844,1884,1911,1914]],
 [45,[458,718,983,1001,1002,1307,1314,1318,1408,1733,1962,1965,320]],
 [60,[595,1524,1854,1855,1856,1857,1858,1859,1860]],
 [180,[1092]],
 [300,[1584]],
 [600,[177,962,1449,1526,1548,1615,1618]]
];
export const TIMED=new Map(GROUPS.flatMap(([s,ids])=>ids.map(id=>['w'+id,s])));
