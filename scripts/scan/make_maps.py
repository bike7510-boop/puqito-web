import numpy as np, cv2, json
N=np.load('normals.npy'); R=np.load('rho.npy'); mask=cv2.imread('mask.png',0)>0
h,w=R.shape
x0,x1,y0,y1=int(w*.25),int(w*.57),int(h*.53),int(h*.655)
n=N[y0:y1,x0:x1].copy(); r=R[y0:y1,x0:x1].copy()
assert mask[y0:y1,x0:x1].mean()>0.98, mask[y0:y1,x0:x1].mean()
# detail normals: remove bag curvature + light-fit bias
lo=cv2.GaussianBlur(n,(0,0),90)
d=n-lo+np.array([0,0,1],np.float32); d/=np.linalg.norm(d,axis=2,keepdims=True)
d[...,2]=np.clip(d[...,2],0.15,1); d/=np.linalg.norm(d,axis=2,keepdims=True)
# image coords: x right, y DOWN. gradients of height z(x,y): p=dz/dx=-nx/nz, q=dz/dy=-ny/nz
p=-d[...,0]/d[...,2]; q=-d[...,1]/d[...,2]
H,W=p.shape
wx=np.fft.fftfreq(W)*2*np.pi; wy=np.fft.fftfreq(H)*2*np.pi; WX,WY=np.meshgrid(wx,wy)
den=WX**2+WY**2; den[0,0]=1
Z=(-1j*WX*np.fft.fft2(p)-1j*WY*np.fft.fft2(q))/den; Z[0,0]=0
z=np.real(np.fft.ifft2(Z)); z-=cv2.GaussianBlur(z,(0,0),120)          # keep stitch-scale relief
# pitch from autocorrelation along x
zc=z-z.mean(); ac=np.real(np.fft.ifft2(np.abs(np.fft.fft2(zc))**2)).mean(0)
pk=np.argmax(ac[30:250])+30
pxmm=8.7            # measured: 87 px stitch pitch at half res, owner gauge 10 st / 10 cm
print('crop',W,H,'stitch pitch px',pk,'-> px/mm',round(pxmm,2),'crop mm',round(W/pxmm),round(H/pxmm))
zmm=z/pxmm             # height in mm (z was in pixel units)
print('height range mm', np.percentile(zmm,1).round(2), np.percentile(zmm,99).round(2))
# albedo: rho, de-lit low frequency, scaled to measured photo median later in Blender
alb=r/ cv2.GaussianBlur(r,(0,0),60)
cv2.imwrite('tex_normal_gl.png',cv2.cvtColor(((d*np.array([1,-1,1])+1)/2*65535).astype(np.uint16),cv2.COLOR_RGB2BGR))
hz=(zmm-zmm.min())/(zmm.max()-zmm.min()); cv2.imwrite('tex_height.png',(hz*65535).astype(np.uint16))
cv2.imwrite('tex_albedo_lum.png',(np.clip(alb*0.5,0,1)*65535).astype(np.uint16))
json.dump({'px_per_mm':pxmm,'w_mm':W/pxmm,'h_mm':H/pxmm,'height_mm':float(zmm.max()-zmm.min())},open('tex.json','w'))
# colour reference: photo 354 crop (diffuse-ish) for hue
a=cv2.imread('a354.png')[y0:y1,x0:x1]; cv2.imwrite('photo_crop.png',a)
print('photo median BGR', np.median(a.reshape(-1,3),0))
