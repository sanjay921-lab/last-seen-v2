export type TextFetcher=(url:string,init:{signal:AbortSignal})=>Promise<{ok:boolean,text:()=>Promise<string>}>
type RecordEntry={refs:number,controller:AbortController,promise:Promise<string>,bytes:number,ready:boolean}

// A lease keeps shared text resident until its last consumer is finished.
export class TextAssets {
  private readonly records=new Map<string,RecordEntry>()
  private readonly fetcher:TextFetcher
  private readonly limit:number
  private readonly entryLimit:number
  started=0
  hits=0
  aborted=0
  failed=0
  received=0
  constructor(fetcher:TextFetcher=fetch.bind(globalThis),limit=64*1024,entryLimit=12){
    this.fetcher=fetcher;this.limit=limit;this.entryLimit=entryLimit
  }
  get bytes(){return [...this.records.values()].reduce((sum,entry)=>sum+entry.bytes,0)}
  get size(){return this.records.size}
  get referenced(){return [...this.records.values()].filter(entry=>entry.refs>0).length}
  get inFlight(){return [...this.records.values()].filter(entry=>!entry.ready).length}
  acquire(url:string){
    let record=this.records.get(url)
    if(record){
      this.hits++
      this.records.delete(url);this.records.set(url,record)
    }else{
      const controller=new AbortController()
      const fresh:RecordEntry={controller,refs:0,ready:false,bytes:0,promise:Promise.resolve('')}
      record=fresh;this.records.set(url,fresh);this.started++
      fresh.promise=Promise.resolve().then(async()=>{
        const response=await this.fetcher(url,{signal:controller.signal})
        if(!response.ok)throw new Error('Could not load '+url)
        const raw=await response.text()
        if(controller.signal.aborted)throw new Error('Cancelled '+url)
        fresh.bytes=new TextEncoder().encode(raw).length
        this.received+=fresh.bytes;fresh.ready=true
        this.trim()
        return raw
      }).catch(error=>{
        if(controller.signal.aborted)this.aborted++
        else this.failed++
        if(this.records.get(url)===fresh)this.records.delete(url)
        throw error
      })
    }
    const owned=record
    owned.refs++
    let released=false
    return {promise:owned.promise,release:()=>{
      if(released)return
      released=true;owned.refs--
      if(!owned.refs&&!owned.ready)owned.controller.abort()
      this.trim()
    }}
  }
  private trim(){
    let bytes=this.bytes
    for(const [url,entry] of this.records){
      if(bytes<=this.limit&&this.records.size<=this.entryLimit)break
      if(entry.refs||!entry.ready)continue
      this.records.delete(url);bytes-=entry.bytes
    }
  }
}
