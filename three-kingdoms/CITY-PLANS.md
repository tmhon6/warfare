# Reading the campaign map

Tap a city to travel from the regional map to its south gate. Tap the main hall for officers and local history, or the gate to plan a march or attack. Use the watchtower to arrange supplies and reinforcements in a friendly city or inspect a rival’s defenses. The waterfront in a friendly river town opens the campaign fleet. Arriving and looking around cost nothing.

In your own city, keep zooming in at the gate, or tap **Troops**, to walk among the garrison. **Plan** shows the overhead layout. **Street** returns to the gate. **Region** pulls back and keeps the city selected for orders. Tap open ground or use Back to clear the selection. The note below the objective, named for the city's landmark, gives a short guide in English or Korean.

The aerial miniature and plan share a drawing. The street view interprets the same city type and period from the south. It is an imagined scene, with distances compressed to show the court, streets and gate together. The banners change with ownership. Friendly patrols reflect garrison size, while rival patrols have a fixed size so they cannot reveal concealed troop counts. The terrain art comes from this game. No historical plan or painting was traced.

Xiangyang and Luoyang are the exception. They are built in 3D on the map itself, so the aerial view, the plan and the gate are one place. Their layouts are imagined within the same rules, and [the shared specification](WORLD-SPEC.md) lists what is still uncertain.

## Eight places with documented features

The source links below describe the features that guided the drawings. The game compresses space, exaggerates roofs and walls, and keeps the main entrance on the south for orientation. The positions of individual buildings, gates and bridges are illustrative. Some clues come from earlier or later descriptions of the same place.

| City | What to look for | Historical reference |
| --- | --- | --- |
| Ye 鄴 | A broad east–west street divides the northern court from southern housing. One tower represents the northwestern terrace complex from 210. | [Xinhua on Ye](https://lw.news.cn/2024-06/17/c_1310778393.htm) and [the Bronze Bird Terrace](https://www.news.cn/20240726/34a01b655bf9469b9efaf0061fad8a5c/c.html) |
| Luoyang 洛陽 | Two earlier palace sites give way to a single northern precinct and three successive gates along a central avenue. The 220 switch stands for the Wei period as a whole. | [Qian Guoxiang on the Han and Wei palace sites](https://www.nopss.gov.cn/n1/2018/0704/c373410-30125781.html) |
| Chengdu 成都 | A smaller western market enclosure joins the larger administrative city, following the earlier paired layout. | [A Brief History of Sichuan, Qin and Han](https://m.thepaper.cn/newsDetail_forward_33139357) |
| Hanzhong 漢中 | A smaller citadel lies within the town, with water along the south. The bridge and exact course of the stream are invented. | [Hantai district history of the walls and early Nanzheng](https://www.htq.gov.cn/hzshtqzf/zjht/lswh/200906/af5e36518629f0291a8b0d43b48ba59b.shtml) |
| Xuchang 許昌 | An elevated, square inner city occupies the southeast. | [Jian’an district account of the survey at the Han and Wei capital](https://www.jianan.gov.cn/jagk/002003/20180711/21d701f7-882c-4a7a-9f56-a59b579a75dc.html) |
| Jianye 建業 | A river bluff west of the city gains the Stone City fort in 212. From 229 a larger court represents the capital period, including later construction. | [Nanjing local history office on the Wu capital](https://dfz.nanjing.gov.cn/gzdt/202403/t20240315_4186987.html) |
| Wu 吳 | A navigable canal and road cross inside the walls. A pair of water gates represents the local tradition of separate land and water entrances. | [Suzhou local history office on the city gates](https://dfzb.suzhou.gov.cn/dfzb/szdq/202502/632a1c32582e48b3b70bc99f55b904df.shtml) |
| Chang’an 長安 | An irregular circuit and two southern precincts recall the sites of Weiyang and Changle. The drawing makes no claim that both Han palaces survived intact. | [China Culture on the Han city](https://en.chinaculture.org/library/2008-02/15/content_36839.htm) and [Xi’an gazetteer](https://dfz.shaanxi.gov.cn/zslm/fzzlk/xbsxsxz/xbsxz/xas_16198/201405/P020240923626369225675.pdf#page=84) |

## One landmark for each city

`dist/engine/places.js` holds one entry per city: the light, the wall and roof materials, the horizon, what grows there, what lies before the south gate, the outline of the walls and a landmark. The aerial plan and the street read the same entry, so the Yellow Crane Tower stands on the same side in both. Landmarks tied to a date change with the campaign year: the Bronze Bird Terrace appears from 210 and the Yellow Crane Tower from 223.

The short note under each city's objective says what the landmark rests on. Some are events of the period, such as the flooding of Xiapi in 198, the broken bridge at Xiaoyao Ford in 215 and Liu Bei's last days at White Emperor City in 223. Some are long-attested local trades or works, such as Chengdu's brocade, Nanyang's ironworks, the Quebei reservoir and Mirror Lake. The Peach Blossom Spring at Wuling is a story written two centuries later, and the caves at Maiji Mountain also came later; the notes say so. The covered bridge at Jian'an is invented. Positions, sizes and building details are imagined everywhere.

Layouts inside the walls still follow the eight documented designs above or one of three imagined ones for hills, rivers and plains.

These choices affect the illustration only. Troop movement, supply, defensive strength and ownership still follow the campaign rules.
