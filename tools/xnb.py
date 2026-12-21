"""อ่านไฟล์ .xnb (LZX) ของเกม — อ่านอย่างเดียว"""
import struct
EXTRA=[0,0]+[i//2 for i in range(0,34)]; EXTRA=[0,0,0,0]+[j for i in range(1,15) for j in (i,i)]
BASE=[0]
for e in EXTRA: BASE.append(BASE[-1]+(1<<e))
class Bits:
    def __init__(s,d): s.d=d;s.p=0;s.b=0;s.n=0
    def need(s,k):
        while s.n<k:
            w=(s.d[s.p]|(s.d[s.p+1]<<8)) if s.p+1<len(s.d) else 0
            s.p+=2; s.b=(s.b<<16)|w; s.n+=16
    def read(s,k):
        if k==0: return 0
        s.need(k); s.n-=k; v=s.b>>s.n; s.b&=(1<<s.n)-1; return v
    def sym(s,t):
        m,tab=t; s.need(m); l,v=tab[s.b>>(s.n-m)]; s.n-=l; s.b&=(1<<s.n)-1; return v
def table(L):
    m=max(L) or 1; tab=[]
    for l in range(1,m+1):
        for i,x in enumerate(L):
            if x==l: tab.extend([(l,i)]*(1<<(m-l)))
    tab.extend([(1,0)]*((1<<m)-len(tab)))
    return m,tab
def lens(b,L,a,z):
    pt=table([b.read(4) for _ in range(20)]); x=a
    while x<z:
        c=b.sym(pt)
        if c==17:
            y=b.read(4)+4; L[x:x+y]=[0]*y; x+=y
        elif c==18:
            y=b.read(5)+20; L[x:x+y]=[0]*y; x+=y
        elif c==19:
            y=b.read(1)+4; c=b.sym(pt); v=(L[x]-c)%17; L[x:x+y]=[v]*y; x+=y
        else: L[x]=(L[x]-c)%17; x+=1
def lzx(data,total):
    out=bytearray(); R=[1,1,1]; ML=[0]*(512+64); LL=[0]*(249+64); typ=0; rem=0; first=True; p=0; mt=lt=at=None
    while p<len(data) and len(out)<total:
        if data[p]==0xFF: frame=(data[p+1]<<8)|data[p+2]; size=(data[p+3]<<8)|data[p+4]; p+=5
        else: size=(data[p]<<8)|data[p+1]; frame=32768; p+=2
        if not size or not frame: break
        b=Bits(data[p:p+size]); p+=size
        if first:
            first=False
            if b.read(1): b.read(16); b.read(16)
        end=len(out)+frame
        while len(out)<end:
            if rem==0:
                typ=b.read(3); rem=(b.read(16)<<8)|b.read(8)
                if typ==2: at=table([b.read(3) for _ in range(8)])
                if typ in(1,2):
                    lens(b,ML,0,256); lens(b,ML,256,512); mt=table(ML[:512]); lens(b,LL,0,249); lt=table(LL[:249])
                elif typ==3:
                    if b.n==0: b.read(16) if False else None
                    pos=b.p-2*(b.n//16); b.n=0;b.b=0
                    R=list(struct.unpack_from('<3I',b.d,pos)); b.p=pos+12
                else: raise ValueError('block type %d'%typ)
            stop=min(end,len(out)+rem); st=len(out)
            if typ==3:
                k=stop-st; out+=b.d[b.p:b.p+k]; b.p+=k; rem-=k
                if rem==0 and b.p&1: b.p+=1
                continue
            while len(out)<stop:
                c=b.sym(mt)
                if c<256: out.append(c); continue
                c-=256; ln=c&7; s=c>>3
                if ln==7: ln+=b.sym(lt)
                ln+=2
                if s==0: off=R[0]
                elif s<3: off=R[s]; R[s]=R[0]; R[0]=off
                else:
                    e=EXTRA[s]; off=BASE[s]-2
                    if typ==2 and e>=3: off+=(b.read(e-3)<<3)+b.sym(at)
                    else: off+=b.read(e)
                    R=[off,R[0],R[1]]
                q=len(out)-off
                if off>=ln: out+=out[q:q+ln]
                else:
                    for i in range(ln): out.append(out[q+i])
            rem-=len(out)-st
        assert len(out)==end,(len(out),end)
    assert len(out)==total,(len(out),total)
    return bytes(out)
class Rd:
    def __init__(s,d): s.d=d;s.p=0
    def v(s):
        r=k=0
        while 1:
            c=s.d[s.p]; s.p+=1; r|=(c&127)<<k; k+=7
            if c<128: return r
    def i(s): x=struct.unpack_from('<i',s.d,s.p)[0]; s.p+=4; return x
    def s(s_): n=s_.v(); t=s_.d[s_.p:s_.p+n].decode('utf8'); s_.p+=n; return t
def load(f):
    d=open(f,'rb').read(); assert d[:3]==b'XNB'
    fl=d[5]
    body=lzx(d[14:],struct.unpack_from('<i',d,10)[0]) if fl&0x80 else d[10:]
    assert not fl&0x40,'LZ4'
    r=Rd(body); rs=[(r.s(),r.i())[0] for _ in range(r.v())]; r.v(); t=rs[r.v()-1]
    if 'DictionaryReader' in t and t.count('System.String')==2:
        o={}
        for _ in range(r.i()): r.v(); k=r.s(); r.v(); o[k]=r.s()
        assert r.p==len(body); return o
    if 'Texture2D' in t:
        from PIL import Image
        r.i(); w=r.i(); h=r.i(); r.i(); n=r.i(); return Image.frombytes('RGBA',(w,h),body[r.p:r.p+n])
    return ('raw',t,body)
