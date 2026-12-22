export default {
  id:'last-1', area:'last', name:'Nine Lights', w:300, h:25, swim:true, rule:'realm', mech:['burrow', 'sluice', 'wet', 'flies', 'beam', 'herd', 'cold', 'cloud', 'pip'], has:['strike', 'dash', 'glide', 'call', 'cloud'],
  line:'Nine paths went out from the hollow. Only one of them went up.',
  coldSecs:14,
  map:`
start 4 17
b # 0 18 16 7
camp 6 17
swarm 215 11
pile 13 17 a
b # 20 9 9 16
pile 23 8 a
nest 26 8
camp 25 8
b # 29 10 3 15
lever 30 9 11 20
pool 32 11 18 11 20
b # 32 22 18 3
lever 36 21 11 20
b # 50 11 10 14
nest 53 10
camp 54 10
b ~ 60 12 5 2
b # 60 14 5 11
b # 65 11 12 14
b # 69 0 3 6
fire 69 10 5
nest 75 10
camp 74 10
moss 80 10 4 1
b # 87 11 9 14
nest 89 10
camp 90 10
b # 92 10 1 1
sun 95 5 0 1
mirror 95 10 0
b # 114 10 10 15
nest 117 9
camp 118 9
drum 122 9 h
herd 100 8 9 66 3 h
b x 124 22 30 1
b # 124 23 30 2
b # 154 11 10 14
nest 157 10
camp 158 10
ray 169 7
ray 176 7
b # 188 11 10 14
nest 190 10
camp 191 10
b i 198 11 14 14
b # 212 11 10 14
nest 218 10
camp 217 10
plate 220 10 p
b # 222 11 24 14
b # 232 0 2 6
door p 232 6 2 5
nest 240 10
camp 241 10
b # 247 9 53 16
tail 290 8 last
do hit 13 17
go 26 8
do hit 30 9
do wait 110
go 36 11 - 34
go 43 11 - 34
go 53 10
do wet 62 12
do hit 69 10
go 75 10
do call 60
go 81 9
go 89 10
do hit 95 10
go 117 9
do hit 122 9
do ride 128 7
do ride 142 7
go 157 10
do ray 169 7
do ray 176 7
go 190 10
go 217 10
go 220 10 - 9
do wait 80
go 239 10
go 250 8
go 290 8
`};
