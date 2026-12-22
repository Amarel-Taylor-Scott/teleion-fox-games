export default {
  id:'river-3', area:'river', name:'Two Heights', w:78, h:24, swim:true, rule:'realm', mech:['sluice'], has:['strike', 'dash', 'glide'],
  line:'One lever knew high and low. The next one knew other numbers.',
  map:`
start 3 11
b # 0 12 10 12
lever 7 11 4 20
pool 10 3 14 19 20
b # 10 22 14 2
kit 16 21 1
b # 24 4 12 20
nest 27 3
lever 33 3 4 19
lever 39 21 4 19
pool 36 4 16 18 20
b # 36 22 16 2
b # 43 4 2 12
b x 43 16 2 1
b # 52 4 3 20
b # 55 11 23 13
spit b 66 10 -1 120
burr b 58 10 5
exit 74 10
do hit 7 11
go 26 3
go 44 21
go 53 3
go 57 10
go 74 10
`};
