export default {
  id:'canopy-1', area:'canopy', name:'A Cloud of Your Own', w:84, h:18, swim:true, rule:'realm', mech:['cloud'], has:['strike', 'dash', 'glide', 'cloud'],
  line:'You do not have to land on what is there. You can land on what you say is there.',
  high:true,
  map:`
start 4 10
b # 0 11 12 7
glyph 6 7 cloud
b # 26 10 8 8
nest 28 9
ray 41 7
b # 50 9 8 9
nest 52 8
b # 68 3 16 15
exit 79 2
go 10 10
go 28 9
go 52 8
go 70 2
go 79 2
`};
