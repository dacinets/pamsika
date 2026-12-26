import json,sys;from PIL import Image
R=sys.argv[1];d=json.load(open(f'rec/{R}/timeline.json'));fr=d['frames']
caps=[m for m in d['marks'] if m['type']=='cap'];out=[]
for i,c in enumerate(caps):
  t=(caps[i+1]['t'] if i+1<len(caps) else d['dur'])-0.05
  out.append([x for x in fr if x['t']<=t][-1]['f'])
ims=[Image.open(f'rec/{R}/{f}').resize((195,422)) for f in out]
cols=10;rows=(len(ims)+cols-1)//cols;c=Image.new('RGB',(195*cols,422*rows))
for i,im in enumerate(ims):c.paste(im,((i%cols)*195,(i//cols)*422))
c.save('/tmp/sheet.jpg',quality=80)
