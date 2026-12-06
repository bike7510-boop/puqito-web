import bpy, math, os, sys, json
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__)); argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def arg(n,d,c=str): return c(argv[argv.index(n)+1]) if n in argv else d
T=json.load(open(D+'/tex.json')); W,H=T['w_mm']/1000,T['h_mm']/1000
DISP=arg('--disp',3.0,float)/1000; COL=arg('--col','#5A2048'); EV=arg('--ev',0.0,float); OUT=arg('--out',D+'/ptest.png')
LX,LY,LZ=[float(v) for v in arg('--light','0.58,-0.48,0.65').split(',')]
for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
sc=bpy.context.scene
bpy.ops.mesh.primitive_plane_add(size=1); pl=bpy.context.active_object; pl.scale=(W,H,1)
bpy.ops.object.transform_apply(scale=True)
sub=pl.modifiers.new('S','SUBSURF'); sub.subdivision_type='SIMPLE'; sub.levels=6; sub.render_levels=6
try:
    sub.use_adaptive_subdivision=True; sub.adaptive_pixel_size=1.0
except Exception as e: print('adaptive n/a',e)
def srgb(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [x/12.92 if x<=0.04045 else ((x+0.055)/1.055)**2.4 for x in c]+[1]
m=bpy.data.materials.new('Crochet'); nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL')
try: m.displacement_method='BOTH'
except Exception: m.cycles.displacement_method='BOTH'
def img(fn):
    n=nt.nodes.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(D+'/'+fn); n.image.colorspace_settings.name='Non-Color'; n.extension='EXTEND'; return n
nmap,hmap,amap=img('tex_normal_gl.png'),img('tex_height.png'),img('tex_albedo_lum.png')
nm=nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=1.0; nt.links.new(nmap.outputs['Color'],nm.inputs['Color'])
nt.links.new(nm.outputs['Normal'],b.inputs['Normal'])
dsp=nt.nodes.new('ShaderNodeDisplacement'); dsp.inputs['Scale'].default_value=DISP; dsp.inputs['Midlevel'].default_value=0.5
nt.links.new(hmap.outputs['Color'],dsp.inputs['Height']); nt.links.new(dsp.outputs['Displacement'],out.inputs['Displacement'])
# albedo = colour * (albedo_lum*2) ; cavities a touch darker from height
mul=nt.nodes.new('ShaderNodeMix'); mul.data_type='RGBA'; mul.blend_type='MULTIPLY'; mul.inputs['Factor'].default_value=1
rgb=nt.nodes.new('ShaderNodeRGB'); rgb.outputs[0].default_value=srgb(COL)
mth=nt.nodes.new('ShaderNodeMath'); mth.operation='MULTIPLY'; mth.inputs[1].default_value=2.0
nt.links.new(amap.outputs['Color'],mth.inputs[0])
sock=lambda node,io,ident:[s for s in getattr(node,io) if s.identifier==ident][0]
nt.links.new(rgb.outputs[0],sock(mul,'inputs','A_Color')); nt.links.new(mth.outputs[0],sock(mul,'inputs','B_Color'))
nt.links.new(sock(mul,'outputs','Result_Color'),b.inputs['Base Color'])
b.inputs['Roughness'].default_value=0.8; b.inputs['Sheen Weight'].default_value=0.12; nt.links.new(sock(mul,'outputs','Result_Color'),b.inputs['Sheen Tint']); b.inputs['Sheen Roughness'].default_value=0.6
pl.data.materials.append(m)
# light: same direction as the photo's (image x right, y down, z to camera) -> world x right, y up, z up
L=bpy.data.lights.new('K','AREA'); L.size=arg('--lsize',0.4,float); L.energy=arg('--power',12.0,float)
lo=bpy.data.objects.new('K',L); sc.collection.objects.link(lo)
v=Vector((LX,-LY,LZ)).normalized()*0.6; lo.location=v; lo.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('W'); sc.world=w; next(n for n in w.node_tree.nodes if n.type=='BACKGROUND').inputs['Strength'].default_value=arg('--amb',0.12,float)
cam=bpy.data.cameras.new('C'); cam.type='ORTHO'; cam.ortho_scale=W
co=bpy.data.objects.new('C',cam); sc.collection.objects.link(co); co.location=(0,0,0.3); sc.camera=co
sc.render.engine='CYCLES'
p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='METAL'; p.get_devices()
for d in p.devices: d.use=True
sc.cycles.device='GPU'; sc.cycles.samples=arg('--samples',64,int); sc.cycles.use_denoising=True
sc.render.resolution_x=1370; sc.render.resolution_y=int(1370*H/W)
sc.view_settings.view_transform='Standard'; sc.view_settings.exposure=EV
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True); print('wrote',OUT)
