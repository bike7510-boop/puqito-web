from PIL import Image, ImageOps
import numpy as np, cv2, os
SRC=os.path.expanduser('~/Developer/puqito-web/assets/3d/src/reference/puqito/')
def load(n,S):
    im=ImageOps.exif_transpose(Image.open(f'{SRC}IMG_0{n}.JPG')).convert('RGB')
    return cv2.cvtColor(np.asarray(im.resize((im.width//S, im.height//S),Image.LANCZOS)), cv2.COLOR_RGB2BGR)
sift=cv2.SIFT_create(6000)
r4=load(355,4); k0,d0=sift.detectAndCompute(cv2.equalizeHist(cv2.cvtColor(r4,cv2.COLOR_BGR2GRAY)),None)
ref=load(355,2); Sm=np.diag([2.,2.,1.])
for n in range(353,360):
    im=load(n,2)
    if n!=355:
        s4=load(n,4); k,d=sift.detectAndCompute(cv2.equalizeHist(cv2.cvtColor(s4,cv2.COLOR_BGR2GRAY)),None)
        m=cv2.BFMatcher().knnMatch(d,d0,k=2); good=[a for a,b in m if a.distance<0.75*b.distance]
        H,mask=cv2.findHomography(np.float32([k[a.queryIdx].pt for a in good]),np.float32([k0[a.trainIdx].pt for a in good]),cv2.RANSAC,2.0)
        # refine at half res with ECC on gradient magnitude (lighting-robust)
        H2=Sm@H@np.linalg.inv(Sm)
        def gm(x):
            g=cv2.cvtColor(x,cv2.COLOR_BGR2GRAY).astype(np.float32); g=cv2.GaussianBlur(g,(0,0),2)
            return cv2.magnitude(cv2.Sobel(g,cv2.CV_32F,1,0),cv2.Sobel(g,cv2.CV_32F,0,1))
        try:
            cc,H3=cv2.findTransformECC(gm(ref),gm(im),np.linalg.inv(H2).astype(np.float32),cv2.MOTION_HOMOGRAPHY,(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,80,1e-5),None,5)
            im=cv2.warpPerspective(im,H3,(ref.shape[1],ref.shape[0]),flags=cv2.INTER_LANCZOS4+cv2.WARP_INVERSE_MAP); print(n,int(mask.sum()),'ecc',round(cc,3))
        except cv2.error as e:
            im=cv2.warpPerspective(im,H2,(ref.shape[1],ref.shape[0]),flags=cv2.INTER_LANCZOS4); print(n,int(mask.sum()),'ecc failed')
    cv2.imwrite(f'a{n}.png',im)
