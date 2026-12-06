import numpy as np, cv2, json
N=list(range(353,360))
imgs=[cv2.imread(f'a{n}.png').astype(np.float32)/255 for n in N]
lin=[np.where(i<=0.04045,i/12.92,((i+0.055)/1.055)**2.4) for i in imgs]
Y=[0.0722*l[...,0]+0.7152*l[...,1]+0.2126*l[...,2] for l in lin]
h,w=Y[0].shape
# bag mask: purple = red & blue > green, in the median image
med=np.median(np.stack(imgs),0); b,g,r=med[...,0],med[...,1],med[...,2]
mask=((r>g*1.25)&(b>g*1.15)&(r<0.75)).astype(np.uint8)
mask=cv2.morphologyEx(mask,cv2.MORPH_OPEN,np.ones((17,17),np.uint8)); mask=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,np.ones((51,51),np.uint8))
n_,lab,st,_=cv2.connectedComponentsWithStats(mask); big=1+np.argmax(st[1:,4]); mask=(lab==big).astype(np.uint8)
cv2.imwrite('mask.png',mask*255)
# low-frequency dome normals from the silhouette (bag lies flat, puffy)
dist=cv2.distanceTransform(mask,cv2.DIST_L2,5); H=np.sqrt(dist)*6.0
H=cv2.GaussianBlur(H,(0,0),50)
gy,gx=np.gradient(H); nl=np.dstack([-gx,-gy,np.ones_like(H)]); nl/=np.linalg.norm(nl,axis=2,keepdims=True)
# fit per-image light vector on blurred intensity: Yb ≈ nl·L
m=(cv2.erode(mask,np.ones((81,81),np.uint8))>0)
idx=np.where(m.ravel())[0][::37]
A=nl.reshape(-1,3)[idx]
L=[]
for y in Y:
    yb=cv2.GaussianBlur(y,(0,0),50).ravel()[idx]
    l,*_=np.linalg.lstsq(A,yb,rcond=None); L.append(l)
L=np.array(L); print('lights (x right, y down, z toward camera):'); print(np.round(L/np.linalg.norm(L,axis=1,keepdims=True),2), np.round(np.linalg.norm(L,axis=1),3))
# per-pixel photometric stereo, drop darkest (shadow) and brightest (specular) sample per pixel
I=np.stack(Y,-1).reshape(-1,len(N)); pix=np.where(mask.ravel()>0)[0]
Ip=I[pix]; order=np.argsort(Ip,1); wts=np.ones_like(Ip); 
rows=np.arange(len(pix)); wts[rows,order[:,0]]=0.05; wts[rows,order[:,-1]]=0.3
G=np.zeros((len(pix),3),np.float32)
# weighted least squares per pixel, vectorised: solve (L^T W L) g = L^T W I
LtW=np.einsum('ki,pk->pik',L,wts)            # p x 3 x k
M=np.einsum('pik,kj->pij',LtW,L); rhs=np.einsum('pik,pk->pi',LtW,Ip)
G=np.linalg.solve(M+1e-6*np.eye(3),rhs[...,None])[...,0]
rho=np.linalg.norm(G,axis=1); n=G/(rho[:,None]+1e-9)
Nimg=np.zeros((h*w,3),np.float32); Nimg[pix]=n; Nimg=Nimg.reshape(h,w,3)
R=np.zeros(h*w,np.float32); R[pix]=rho; R=R.reshape(h,w)
np.save('normals.npy',Nimg); np.save('rho.npy',R)
# visualise
vis=((Nimg*np.array([1,-1,1])+1)/2*255).astype(np.uint8)[...,::-1]   # OpenGL-ish: +y up
vis[mask==0]=(128,128,255)[::-1]
cv2.imwrite('normal_vis.png',vis)
alb=lin[1]/(np.maximum(np.einsum('hwc,c->hw',Nimg,L[1]),0.05)[...,None]); 
json.dump({'L':L.tolist()},open('lights.json','w'))
