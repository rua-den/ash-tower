import bpy as B, math, os
from mathutils import Vector
s=B.context.scene
s.render.engine='CYCLES'
s.cycles.samples=28
s.cycles.use_denoising=False
s.cycles.max_bounces=2
s.render.resolution_x=1430;s.render.resolution_y=930;s.render.resolution_percentage=100
s.view_settings.view_transform='Standard'
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.53,.52,.51,1)
def place(data,pos):
    o=B.data.objects.new(data.name,data);s.collection.objects.link(o)
    o.location=pos
    o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
    return o
cam=B.data.cameras.new('Orthographic')
cam.type='ORTHO';cam.ortho_scale=3.04
s.camera=place(cam,(0,-6,1))
for pos,w in [((-1,-3,4),240),((2,1,3),260)]:
    l=B.data.lights.new('Softbox','AREA');l.energy=w;l.shape='DISK';l.size=3
    place(l,pos)
body=B.data.objects['SurvivorV1']
for x,a in [(-1.11,180),(-.38,90),(.34,0),(1.06,-39)]:
    o=B.data.objects.new('Check',body.data);s.collection.objects.link(o)
    o.location.x=x;o.rotation_euler.z=math.radians(a)
body.hide_render=True
s.camera.location.z=.93
s.render.filepath=os.path.abspath('docs/art/hero/survivor-check.png')
B.ops.render.render(write_still=True)
