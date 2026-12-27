"""Read-only, limited SDNA reader for the supplied uncompressed Blender 2.90 file.
Does not load linked files, evaluate drivers or run embedded scripts.
"""
import re, struct, pathlib, math

class Record:
    def __init__(self, src, name, at):
        self.src, self.name_, self.at = src, name, at

    def __getattr__(self,key):
        src=self.src
        typ,ofs,count,pointer=src.fields[self.name_][key]
        p=self.at+ofs
        if pointer: return src.data.get(struct.unpack_from('<Q',src.raw,p)[0])
        if typ=='char' and count>1: return src.raw[p:p+count].split(b'\0')[0].decode('utf-8','replace')
        fmt={'float':'f','double':'d','int':'i','short':'h','char':'b','uchar':'B','ushort':'H','uint':'I'}.get(typ)
        if fmt: values=struct.unpack_from('<'+str(count)+fmt, src.raw,p)
        else: values=[Record(src,typ,p+i*src.size[typ]) for i in range(count)]
        return values[0] if count==1 else values

    def __repr__(self): return f'{self.name_}@{self.at}'

    def items(self):
        cur=self.first
        while cur:
            yield cur
            cur=cur.next

    def array(self,count):
        size=self.src.size[self.name_]
        return [Record(self.src,self.name_,self.at+size*i) for i in range(count)]

class Blend:
    def __init__(self,path):
        f=self.raw=pathlib.Path(path).read_bytes()
        assert f[:12]==b'BLENDER-v290'
        p=12
        blocks=[]
        while p+24<=len(f):
            code,n,addr,index,count=struct.unpack_from('<4sIQII',f,p)
            p+=24
            if code==b'DNA1': dna=p
            if addr: blocks.append((addr,index,p))
            p+=n
        p=dna+4
        def read(fmt):
            nonlocal p
            r=struct.unpack_from('<'+fmt,f,p)
            p+=struct.calcsize('<'+fmt)
            return r[0] if len(r)==1 else r
        def strings(label):
            nonlocal p
            assert read('4s')==label
            a=[]
            for i in range(read('I')):
                end=f.index(0,p)
                a.append(f[p:end].decode())
                p=end+1
            p=(p+3)&~3
            return a
        names=strings(b'NAME')
        types=strings(b'TYPE')
        assert read('4s')==b'TLEN'
        self.size=dict(zip(types,read(str(len(types))+'H')))
        p=(p+3)&~3
        assert read('4s')==b'STRC'
        records=[]
        self.fields={}
        for i in range(read('I')):
            typ,num=read('HH')
            name=types[typ]
            records.append(name)
            ofs=0
            fields=self.fields[name]={}
            for _ in range(num):
                t,k=read('HH')
                field=names[k]
                key=re.search('[a-zA-Z_][a-zA-Z_0-9]*',field)[0]
                ptr='*' in field
                count=math.prod(map(int,re.findall(r'\[(\d+)\]',field)))
                fields[key]=(types[t],ofs,count,ptr)
                ofs+=count*(8 if ptr else self.size[types[t]])
        self.data={addr:Record(self,records[index],p) for addr,index,p in blocks}

    def objects(self,typ): return [obj for obj in self.data.values() if obj.name_==typ]
