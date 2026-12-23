"""Run with Blender 4.3 from repository root, in an empty/factory scene."""
import bpy, os, math
from math import sin, cos, pi, acos, atan2
from mathutils import Vector, Quaternion, Euler
B=bpy
B.ops.object.select_all(action='SELECT')
B.ops.object.delete(use_global=False)
scene=B.context.scene
scene.render.fps=30
def point(x,y,d): return Vector((x,-d,852-y))*.0022
def obj(name,data):
    ob=B.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    return ob
arm=B.data.armatures.new('Survivor')
rig=obj('Ash',arm)
B.context.view_layer.objects.active=rig
rig.select_set(True)
B.ops.object.mode_set(mode='EDIT')
def joint(name,parent,x,y,d=0):
    b=arm.edit_bones.new(name)
    b.head=point(x,y,d)
    b.tail=b.head+Vector((0,0,.06))
    if parent: b.parent=arm.edit_bones[parent]
joint('Origin',None,0,852)
joint('Hips','Origin',0,434)
joint('Spine','Hips',0,365)
joint('Neck','Spine',0,151)
joint('Head','Neck',0,108)
for s,k in [(-1,'L'),(1,'R')]:
    joint('Thigh'+k,'Hips',s*41,434)
    joint('Shin'+k,'Thigh'+k,s*56,624)
    joint('Foot'+k,'Shin'+k,s*67,814)
    joint('UpperArm'+k,'Spine',s*86,192)
    joint('Forearm'+k,'UpperArm'+k,s*102,303)
    joint('Hand'+k,'Forearm'+k,s*116,405,-13)
joint('Sword','HandR',109,443,-19)
B.ops.object.mode_set(mode='OBJECT')
verts=[]; faces=[]; uvs=[]; weights=[]
def clamp(t,a,b): return max(a,min(t,b))
def skin(b,y):
    if isinstance(b,str):return [(b,1)]
    prev=b[0]
    for nxt,center,r in b[1:]:
        t=clamp((y-center+r)/(2*r),0,1)
        if t<1:return [(prev,1-t),(nxt,t)] if t else [(prev,1)]
        prev=nxt
    return [(prev,1)]
def patch(x,y,w,h):
    return lambda X,Y,D,u,v,t,back:(x+u*w,y+h*t)
def project(x,y,d,u,v,t,back):
    return (838+x if back else 270-x,y)
# Horizontal rings. Split UV seams independently of the skin and smooth normals.
def loft(b,rows,uv=project,n=16,fold=0,power=1,warp=None,side=None):
    base=len(verts); data=[]
    for i,(y,c,w,r,z) in enumerate(rows):
        t=i/(len(rows)-1)
        for j in range(n):
            a=2*pi*j/n
            def shape(m):return math.copysign(abs(m)**power,m)
            u,v=shape(sin(a)),shape(-cos(a))
            f=sin(3*a+i*2.4)+.5*cos(a*5-i*.83)
            x=c+u*(w+fold*f); d=z+v*(r+fold*f)
            h=y+fold*2*sin(2*a+i)
            if warp:x,h,d=warp(x,h,d,u,v,t)
            verts.append(point(x,h,d)); weights.append(skin(b,h))
            data.append((x,h,d,u,v,t))
    def face(ids,back,mapper=uv):
        ids=ids[::-1]
        faces.append([base+j for j in ids])
        uvs.extend([mapper(*data[j],back) for j in ids])
    for i in range(len(rows)-1):
        for j in range(n):
            p=i*n+j;q=i*n+(j+1)%n
            a=2*pi*(j+.5)/n
            face([p,p+n,q+n,q],-cos(a)>0,side if side and abs(sin(a))>.71 else uv)
    face(list(range(n)),False)
    face(list(reversed(range(len(data)-n,len(data)))),True)
coat=['Spine',('Hips',370,49)]
def jacket(x,y,d,u,v,t,b):
    return (838+u*min(71,abs(x/u) if u else 70)*.94 if b else 270-.93*x,clamp(y,150,396))
loft(coat,[(145,0,39,34,1),(155,0,68,45,0),(168,0,87,49,0),(189,0,88,54,-2),(215,0,79,56,-4),(250,0,72,53,-3),(284,0,68,48,0),(300,0,69,48,1),(322,0,73,50,0),(341,0,75,53,0),(370,0,82,57,0),(389,0,85,59,0),(401,0,85,59,0)],jacket,32,1.5,.77)
# Hood, folded rim and scarf
loft('Spine',[(137,0,42,25,32),(145,0,69,29,41),(152,0,72,30,46),(165,0,61,29,52),(178,0,48,23,59),(195,0,29,17,63),(205,0,12,7,61)],lambda x,y,d,*a:(838+x*.84,clamp(y,145,198)),24,1.3)
loft('Neck',[(89,0,20,21,2),(112,0,22,24,1),(140,0,24,26,0),(165,0,34,29,0)],patch(270,115,17,32))
def scarf(x,y,d,u,v,t,b):
    return (839+u*36,113+t*25) if b else (270-u*34,155+28*t-13*u*u)
loft('Spine',[(113,0,28,26,7),(119,0,40,34,5),(127,0,39,39,1),(131,0,47,43,-2),(137,0,48,47,-1),(141,0,45,49,-1),(147,0,56,52,-1),(155,0,51,51,-3),(160,0,43,48,-6)],scarf,32,1.6,1,lambda x,y,d,u,v,t:(x,y+max(0,-v)*(25+5*sin(u*4))-v*9,d))
for i in range(2):
    loft('Spine',[(148,-42,11,8,-36),(173,-42,14,7,-49),(206,-39,15,6,-58),(240,-40+i*10,14,5,-61),(284-i*39,-42+i*13,15,4,-59),(300-i*49,-43+i*14,12,3,-58)],patch(309,171,10,105),12,1)
# Jaw, cheek planes, nose ridge and ears
def faceuv(x,y,d,u,v,t,b):
    if b:return (838+x*.84,min(105,y))
    return (270-x*.96,y)
loft('Head',[(39,0,18,24,1),(52,0,30,36,0),(66,0,32,40,-1),(73,0,32,40,0),(78,0,32,39,0),(84,0,31,40,-1),(92,0,28,38,-3),(100,0,26,35,-5),(109,0,23,28,-11),(116,0,15,17,-21),(120,0,7,9,-28)],faceuv,40,0,.87,lambda x,y,d,u,v,t:(x,y,d-max(0,-v)*max(0,1-abs(x)/8)*max(0,1-abs(y-91)/17)*10))
for s in [-1,1]:
    loft('Head',[(78,s*31,3,4,0),(83,s*32,5,8,1),(94,s*31,4,5,1),(98,s*30,2,3,0)],patch(562,76,4,17),10)
hair=patch(839,42,24,43)
loft('Head',[(26,0,7,10,3),(30,0,22,27,2),(39,0,33,39,1),(54,0,40,46,2),(69,0,39,43,6),(83,0,35,30,15),(104,0,25,16,24),(113,0,20,8,25)],lambda x,y,d,u,v,t,b:(838+x*.74,clamp(y+3,42,99)) if b else (270-x*.64,clamp(y+4,42,48)),28,1)
for i in range(36):
    a=2*pi*i/36; u=sin(a);v=-cos(a); h=27+6*sin(i*7)
    end=79+24*v+8*sin(5*a)+5*sin(i*9)
    loft('Head',[(h,9+u*9,4,6,10*v),(h+8,5+u*25,10,11,v*29),(h+19,(35+5*sin(i))*u+4,8,9,43*v),(end*.6+22,37*u-3,6,7,(43+3*sin(i))*v),(end,-5+u*(36+9*sin(i)),.3,.3,44*v+4)],hair,7)
for i in range(7):
    x=i*4-21
    loft('Head',[(33,8,5,5,-22),(44,x*.45,8,7,-38),(55,x,6,6,-43),(70+9*sin(i*2),x-12,.2,.2,-43)],hair,8)
# Raised messenger bag. Project artwork in the tilted local frame.
def bagwarp(x,y,d,u,v,t):return (x,y-.26*(x-15),d-6)
def leather(x,y,d,u,v,t,b):return (854+.89*(x-15),275+.9*(y-275))
loft('Spine',[(225,15,39,11,72),(232,15,49,21,73),(248,15,51,24,74),(304,15,50,24,72),(321,15,46,19,71),(325,15,38,13,70)],leather,24,0,.47,bagwarp)
loft('Spine',[(225,15,42,10,83),(232,15,48,11,91),(245,15,48,7,97),(276,15,47,6,97),(281,15,41,5,96)],leather,24,0,.45,bagwarp)
for s,k in [(-1,'L'),(1,'R')]:
    loft('Spine',[(148,s*56,7,13,15),(157,s*60,8,15,40),(180,s*54,8,7,53),(207,s*45,8,6,60),(232,s*36,8,6,69),(256,s*30,8,6,77)],patch(812,245,5,28),10,0,.6)
    armchain=['UpperArm'+k,('Forearm'+k,302,29),('Hand'+k,405,16)]
    def limb(y,x,w,r,d):return (y,s*x,w,r,d)
    def rows(seq):return [limb(*r) for r in seq]
    def sleeve(x,y,d,u,v,t,b):
        c=86+clamp((y-177)*.13,0,16)
        return ((838+s*c+u*12) if b else (270-s*c-u*12),clamp(y,184,307))
    loft(armchain,rows([(163,75,9,17,0),(175,82,16,30,0),(195,85,21,34,0),(228,92,22,32,2),(249,94,22,31,2),(259,96,21,29,1),(266,97,18,25,1),(275,99,24,30,1),(281,101,21,27,0),(290,101,26,30,0),(298,102,21,27,0),(303,102,24,28,0),(315,102,22,24,-1),(319,102,19,22,-2)]),sleeve,16,1.65,side=lambda x,y,d,u,v,t,b:(574+v*18,clamp(y,187,292)))
    loft(armchain,rows([(299,101,16,18,0),(320,102,18,21,-2),(337,105,17,19,-4),(365,111,13,15,-8),(393,116,10,12,-12),(409,116,10,11,-13)]),patch(162,325,7,29))
    loft(armchain,rows([(392,116,12,14,-13),(397,116,13,15,-13),(409,116,12,14,-13),(418,116,13,17,-15),(434,115,14,21,-18),(446,114,12,19,-19),(452,113,10,17,-19)]),patch(154,405,8,39),14)
    for j in range(4):
        z=-33+j*9
        if k=='R':
            # Bend the gloved fingers around the hilt, leaving the thumb above.
            loft('HandR',rows([(437,118,8,6,z),(448,117,9,6,z),(455,110,8,5,z),(451,102,6,5,z),(442,101,5,4,z)]),patch(154,427,5,18),10)
            continue
        loft('Hand'+k,rows([(441,115,9,6,z),(453,114,8,5,z),(460,109,6,4,z),(468,103,5,4,z),(474-j*2,101,3,3,z)]),lambda x,y,d,u,v,t,b:(155+u*4,435+t*18) if y<460 else (162+u*3,466),8)
    loft('Hand'+k,rows([(417,110,7,7,-29),(433,102,6,6,-34),(451,99,5,5,-31),(458,99,3,4,-29)]),patch(156,426,4,18),8)
    leg=['Hips',('Thigh'+k,421,43),('Shin'+k,622,43),('Foot'+k,801,25)]
    def pants(x,y,d,u,v,t,b):
        c=clamp(39+(y-410)*.103,39,67)
        w=clamp(28-(y-452)*.057,15,27)
        return ((838+s*c+u*w) if b else (270-s*c-u*w),clamp(y,406,738))
    loft(leg,rows([(372,36,33,43,0),(402,37,40,53,1),(425,38,41,52,1),(446,40,41,51,0),(475,43,37,47,0),(522,49,34,42,0),(554,52,30,37,-1),(576,54,26,32,-4),(589,55,29,34,-5),(605,56,26,30,-2),(618,57,25,30,0),(625,58,28,31,2),(635,59,25,29,4),(652,61,28,34,5),(686,64,27,32,6),(699,65,25,28,4),(708,65,29,31,3),(719,66,23,25,2),(729,66,27,28,1),(744,66,21,21,0),(758,66,18,18,0)]),pants,20,1.65,.87,side=lambda x,y,d,u,v,t,b:(clamp(542+(y-514)*.143,541,565)+v*18,clamp(y,490,730)))
    loft('Thigh'+k,rows([(470,74,8,27,1),(480,77,9,31,1),(496,77,10,30,1),(501,77,8,28,1),(546,77,8,26,1),(553,75,5,25,1)]),lambda x,y,d,u,v,t,b:(548+v*20,clamp(y,483,545)),12,0,.44)
    def boot(x,y,d,u,v,t,b):
        
        return (838+s*66+u*12 if b else 270-s*(64+max(0,y-812)*.32)-u*9,clamp(y,750,848))
    loft(leg,rows([(741,66,22,24,1),(750,66,23,26,1),(758,66,21,23,0),(786,66,19,24,0),(799,66,20,25,-2),(810,67,21,33,-7),(818,70,22,45,-15),(824,72,23,54,-22),(830,73,24,59,-24),(839,73,24,60,-24),(841,73,25,61,-24),(851,73,25,61,-24)]),boot,20,0,.7,lambda x,y,d,u,v,t:(x-s*(d+20*t)*.15,y,d),side=lambda x,y,d,u,v,t,b:(clamp(562+d*.74,497,580),clamp(y+3,760,847)))
mesh=B.data.meshes.new('Survivor')
mesh.from_pydata(verts,[],faces);mesh.update()
body=obj('SurvivorV1',mesh)
layer=mesh.uv_layers.new()
for loop,(x,y) in zip(layer.data,uvs):loop.uv=(x/1672,1-y/941)
for p in mesh.polygons:p.use_smooth=True
for b in arm.bones:body.vertex_groups.new(name=b.name)
for i,ws in enumerate(weights):
    for name,w in ws:body.vertex_groups[name].add([i],w,'REPLACE')
body.parent=rig
body.modifiers.new('Skin','ARMATURE').object=rig
mat=B.data.materials.new('Canvas leather and silk')
mat.use_nodes=True
tree=mat.node_tree
tex=tree.nodes.new('ShaderNodeTexImage')
tex.image=B.data.images.load(os.path.abspath('docs/art/hero/ash-tower-hero-v1.png'))
tex.image.pack()
p=tree.nodes['Principled BSDF']
p.inputs['Roughness'].default_value=.89
p.inputs['Specular IOR Level'].default_value=.16
tree.links.new(tex.outputs[0],p.inputs[0])
mesh.materials.append(mat)
def plant(s,k,ankle,pitch=0,toe=0):
    # Solve each knee from the measured offsets. Hold the sole in world
    # orientation even as the pelvis yaws into the supporting leg.
    hipQ=hip.rotation_euler.to_quaternion()
    start=Vector(hip.location)+Vector((0,.9196,0))+hipQ @ Vector((s*.0902,0,0))
    ray=ankle-start
    bend=acos(clamp((ray.length_squared-2*.418**2-.0572**2)/(2*.418**2),-1,1))
    bent=Vector((s*.0572,-.418*(1+cos(bend)),.418*sin(bend)))
    thigh=bent.rotation_difference(ray)
    rot('Thigh'+k,*(hipQ.inverted() @ thigh).to_euler())
    rot('Shin'+k,-bend)
    sole=Quaternion((0,1,0),toe-.055*s) @ Quaternion((1,0,0),pitch)
    rot('Foot'+k,*((thigh @ Quaternion((1,0,0),-bend)).inverted() @ sole).to_euler())

# In-place cycles, Y-up local axes. Each stride has two alternating contacts.
rig.animation_data_create()
for name,frames,stride,run in [('Idle',80,0,0),('Walk',32,1,0),('Run',40,1,1),('Sprint',40,1,1)]:
    fast=int(name=="Sprint")
    action=B.data.actions.new(name)
    action.use_fake_user=True
    rig.animation_data.action=action
    for f in range(frames+1):
        phase=2*pi*f/frames
        w=cos(phase-.35)*stride
        breath=sin(phase)*(1-stride)
        def rot(b,x=0,y=0,z=0):
            pb=rig.pose.bones[b]
            pb.rotation_mode='XYZ'
            pb.rotation_euler=(x,y,z)
            pb.keyframe_insert(data_path='rotation_euler',frame=f)
        hip=rig.pose.bones['Hips']
        # Contact, compression, toe-off and flight. The centre of mass
        # reaches its lowest point while weight is on the supporting leg.
        load=cos(phase*2-1.34) if run else cos(phase*2-1.63)
        h=.915+.004*breath-stride*(.036+.017*load)+run*(-.009-.013*load)-fast*(.008+.009*load)
        hip.location=((.016+.012*run)*cos(phase-.7)*stride,h-.9196,0)
        hip.keyframe_insert(data_path='location',frame=f)
        rot('Hips',0,(.057+.033*run+.036*fast)*w,.028*sin(phase-.3)*stride-.033*w*run)
        rot('Spine',-.018+.018*breath-.068*stride-.09*run-.122*fast-.023*load*run,-(.15+.094*run+.056*fast)*cos(phase-.54)*stride,-.048*w)
        rot('Neck',.056*stride+.068*run+.088*fast,.136*w,.019*w)
        rot('Head',.017*breath+.014*load*run,.049*breath+.015*w,-.018*breath)
        for s,k in [(-1,'L'),(1,'R')]:
            t=(f/frames+(0 if s>0 else .5))%1
            # Coordinates in model space. Move the ankle backwards at ground
            # speed during stance. Toe pitch rolls through toe-off and recovery.
            keys=([(0,.326,.098,.12),(.105,.0005,.084,0),(.19,-.263,.091,-.04),
                  (.28,-.45,.228,-.81),(.42,-.386,.492,-1.26),(.54,-.197,.542,-1.27),
                  (.69,.107,.378,-.74),(.81,.374,.24,-.32),(.91,.45,.141,.07),(1,.326,.098,.12)]
                  if fast else [(0,.294,.103,.16),(.07,.133,.084,0),(.15,-.051,.084,0),(.235,-.2465,.093,-.055),
                  (.326,-.416,.185,-.57),(.445,-.406,.377,-1.08),(.55,-.244,.458,-1.15),
                  (.68,.03,.341,-.76),(.802,.268,.209,-.23),(.917,.375,.142,.086),(1,.294,.103,.16)]
                  if run else [(0,.264,.108,.23),(.1,.166,.084,0),(.3,-.047,.084,0),
                  (.47,-.228,.09,-.04),(.57,-.303,.154,-.42),(.68,-.18,.212,-.56),
                  (.80,.062,.174,-.28),(.93,.271,.132,.12),(1,.264,.108,.23)])
            i=next(i for i in range(len(keys)-1) if keys[i+1][0]>=t)
            def sample(j):
                def tangent(i):
                    if i==0 or i==len(keys)-1:
                        return (-3.1 if fast else -2.3 if run else -1.07) if j==1 else (-.31 if j==2 else -.5)
                    return (keys[i+1][j]-keys[i-1][j])/(keys[i+1][0]-keys[i-1][0])
                dt=keys[i+1][0]-keys[i][0]
                u=(t-keys[i][0])/dt
                a=u*u*(3-2*u)
                return keys[i][j]*(1-a)+keys[i+1][j]*a+dt*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1))
            reach=sample(1)*stride
            if stride:
                ankle=Vector((s*(.103+.017*cos(2*pi*t)) if not run else s*(.086+.014*sin(2*pi*t)),sample(2),-reach))
                plant(s,k,ankle,sample(3))
            else:
                bend=2*acos(clamp((h-.084)/.836,-1,1))
                rot('Thigh'+k,bend*.5)
                rot('Shin'+k,-bend)
                rot('Foot'+k,bend*.5)
            pump=cos(phase-.32)*stride
            if s<0:
                rot('UpperArmL',pump*(.34+.32*run+.13*fast)-.19*stride-.11*run+.021*breath,0,-.08-.058*stride)
                rot('ForearmL',.16+.32*stride+.65*run+.14*fast+.24*cos(phase-1.04)*stride)
            else:
                rot('UpperArmR',-.18-(.31+.135*run)*pump-.15*run,-.10+.09*run*sin(phase),.16+.093*stride)
                rot('ForearmR',.65+.12*stride+.16*run-.15*cos(phase-.82)*stride)
            rot('Hand'+k,.035*breath)
def ease(t,a,b):
    u=clamp((t-a)/(b-a),0,1)
    return u*u*(3-2*u)

# One-shot actions. Each braking leg has its own support point. For cuts
# the exit of one side is the ready pose of the opposite side.
for kind,frames in [('Brake',14),('Pivot',11),('Slash',26)]:
    for side,label in [(-1,'L'),(1,'R')]:
        action=B.data.actions.new(kind+label)
        action.use_fake_user=True
        rig.animation_data.action=action
        for f in range(frames+1):
            t=f/frames
            load=sin(pi*ease(t,0,1))
            pivot=kind=='Pivot'
            slash=kind=='Slash'
            if slash:
                u=ease(t,.11,.687)
                arc=side*(2*u-1)
                drive=sin(pi*u)
                pull=sin(pi*ease(t,0,.34))
                settle=sin(pi*ease(t,.47,.95))
                twist=arc+.10*side*settle-.07*side*pull
                hip.location=(.046*twist,-.082-.032*drive+.012*pull,.026*pull-.072*drive)
                rot('Hips',0,-.37*twist,.038*arc)
                rot('Spine',-.14-.12*drive+.10*pull-.06*settle,-.57*arc-.09*side*drive,.15*arc)
                rot('Neck',.12,.56*arc,-.14*arc)
                rot('Head',-.03,.17*arc,-.017*arc)
                rot('UpperArmR',1.39+.42*arc,-.48*arc,.17+.24*arc)
                rot('ForearmR',.12+.46*arc*arc+.16*pull+.09*settle,0,-.12)
                rot('HandR',.06,-.12*arc,.13*arc)
                rot('UpperArmL',-.4+.26*arc,.4,-.49-.25*drive)
                rot('ForearmL',1.07-.39*drive,0,.23)
                rot('HandL',.05)
                for s,k in [(-1,'L'),(1,'R')]:
                    plant(s,k,Vector((s*.182,.084,s*.148)),0,-.15*arc)
                hand=Quaternion()
                for name in ['Hips','Spine','UpperArmR','ForearmR','HandR']:
                    hand=hand @ rig.pose.bones[name].rotation_euler.to_quaternion()
                blade=Euler((.48*arc-.12+.08*pull-.09*settle-pi/2,.11-1.57*arc,.28*arc),'ZXY').to_quaternion()
                rot('Sword',*(hand.inverted() @ blade).to_euler())
            else:
                weight=1-ease(t,.32,1)
                hip.location=(side*(.056 if pivot else .036)*load,-.025-.095*load,.055*load)
                yaw=side*(.23 if pivot else -.13)
                rot('Hips',0,yaw*load,-.046*side*load)
                rot('Spine',-.11+(.18 if not pivot else -.14)*load,-.62*yaw*load,side*(-.15 if pivot else -.06)*load)
                rot('Neck',.045,-yaw*.5*load,side*.12*load)
                rot('Head',.05*load,side*.14*weight,0)
                for s,k in [(-1,'L'),(1,'R')]:
                    lead=s==side
                    step=ease(t,.21,.88)
                    lift=0 if lead else .098*sin(pi*step)
                    reach=(.275*weight if lead else -.21*(1-step))
                    plant(s,k,Vector((s*(.1474+.068*load),.084+lift,-reach)), -.33*lift*8,yaw*weight)
                    rot('UpperArm'+k,-.14-s*side*.42*weight,0,s*(.15+.28*load))
                    rot('Forearm'+k,.54+.39*load+.13*s*side*weight)
                    rot('Hand'+k,.09*load)
                rot('Sword')
            hip.keyframe_insert(data_path='location',frame=f)
rig.animation_data.action=B.data.actions['Idle']
scene.frame_start=0;scene.frame_end=80
scene.frame_set(0)
B.context.preferences.filepaths.save_version=0
B.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/Survivor.blend'),compress=True)
B.ops.export_scene.gltf(filepath=os.path.abspath('assets/models/survivor.glb'),export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_yup=True,export_skins=True,export_image_format='JPEG',export_jpeg_quality=95)
