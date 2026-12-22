export default {
  id:'canopy-4', area:'canopy', name:'Nothing Below', w:140, h:20, swim:true, rule:'realm', mech:['cloud'], has:['strike', 'dash', 'glide', 'cloud'],
  line:'Eleven rays, nine clouds, and one very long way down.',
  high:true,
  map:`
start 4 10
b # 0 11 9 9
ray 13 7
ray 20 7
ray 28 8
ray 36 7
b # 48 10 5 10
nest 50 9
ray 57 6
ray 64 4
bee b 70 6 2 200
ray 72 7
ray 80 7
b o 90 9 4 1
nest 91 8
ray 97 5
ray 104 5
puff b 110 7
ray 113 5
b # 124 9 16 11
tail 135 8 canopy
go 8 10
do ray 13 7
do ray 20 7
do ray 28 8
do ray 36 7
go 50 9
do ray 57 6
do ray 64 4
do ray 72 7
do ray 80 7
go 91 8
do ray 97 5
do ray 104 5
do ray 113 5
go 126 8
go 135 8
`};
