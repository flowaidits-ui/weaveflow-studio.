import React, { useCallback, useRef, useState } from "react";
import ReactFlow, { Background, Controls, MiniMap, Handle, Position, addEdge, useEdgesState, useNodesState } from "reactflow";
import { Image, Video, BrainCircuit, Download, Upload, Play, Plus, Trash2, Settings2, Workflow, AlertCircle } from "lucide-react";

const initialNodes = [
  { id:"image-1", type:"asset", position:{x:80,y:100}, data:{kind:"image",title:"Character Image",fileName:"",preview:""} },
  { id:"video-1", type:"asset", position:{x:80,y:340}, data:{kind:"video",title:"Motion Reference",fileName:"",preview:""} },
  { id:"kling-1", type:"kling", position:{x:440,y:190}, data:{title:"Kling Motion Control",version:"V2.6",model:"Standard",orientation:"video",keepSound:true,prompt:"Transfer the movements from the reference video to the character in the image. Preserve the character identity and outfit."} }
];
const initialEdges = [
  {id:"e1",source:"image-1",target:"kling-1",sourceHandle:"out",targetHandle:"image"},
  {id:"e2",source:"video-1",target:"kling-1",sourceHandle:"out",targetHandle:"video"}
];

function AssetNode({data, id}) {
  const Icon = data.kind === "image" ? Image : Video;
  return <div className="node asset-node">
    <Handle type="source" position={Position.Right} id="out" />
    <div className="node-head"><Icon size={17}/><b>{data.title}</b><span className="pill">INPUT</span></div>
    <div className="asset-preview">{data.preview ? <img src={data.preview} alt="preview"/> : <div className="placeholder"><Icon size={28}/><span>{data.kind === "image" ? "Upload character image" : "Upload motion video"}</span></div>}</div>
    <div className="filename">{data.fileName || "Belum ada file dipilih"}</div>
    <div className="handle-hint">Output: file</div>
  </div>;
}
function KlingNode({data}) {
  return <div className="node kling-node">
    <Handle type="target" position={Position.Left} id="image" style={{top:"32%"}}/>
    <Handle type="target" position={Position.Left} id="video" style={{top:"57%"}}/>
    <Handle type="source" position={Position.Right} id="result"/>
    <div className="node-head"><BrainCircuit size={18}/><b>{data.title}</b><span className="pill red">MODEL</span></div>
    <div className="model-sub">fal.ai · Motion transfer</div>
    <div className="node-field"><label>Prompt</label><div className="fake-input">{data.prompt}</div></div>
    <div className="two-fields"><div><label>Version</label><strong>{data.version}</strong></div><div><label>Model</label><strong>{data.model}</strong></div></div>
    <div className="two-fields"><div><label>Orientation</label><strong>{data.orientation}</strong></div><div><label>Keep sound</label><strong>{data.keepSound ? "On" : "Off"}</strong></div></div>
    <div className="handle-hint">Inputs: image + video · Output: result</div>
  </div>;
}
const nodeTypes = {asset:AssetNode,kling:KlingNode};

export default function App(){
  const [nodes,setNodes,onNodesChange] = useNodesState(initialNodes);
  const [edges,setEdges,onEdgesChange] = useEdgesState(initialEdges);
  const [selected,setSelected] = useState("kling-1");
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("Workflow contoh siap. Upload gambar dan video referensi untuk mulai.");
  const [result,setResult] = useState("");
  const imageRef = useRef(null), videoRef = useRef(null), importRef = useRef(null);
  const model = nodes.find(n=>n.id===selected && n.type==="kling") || nodes.find(n=>n.type==="kling");
  const updateModel = (key,value) => setNodes(ns=>ns.map(n=>n.type==="kling" ? {...n,data:{...n.data,[key]:value}} : n));
  const onConnect = useCallback(params=>setEdges(eds=>addEdge({...params,animated:true},eds)),[setEdges]);
  const onNodeClick = (_,node)=>setSelected(node.id);
  const updateAsset = (id,file) => {
    if(!file) return;
    const preview = URL.createObjectURL(file);
    setNodes(ns=>ns.map(n=>n.id===id?{...n,data:{...n.data,fileName:file.name,preview,fileObject:file}}:n));
    setNotice(`${file.name} siap digunakan sebagai input.`);
  };
  const exportFlow = () => {
    const safeNodes = nodes.map(({data,...n})=>({...n,data:{...data,fileObject:undefined,preview:undefined}}));
    const blob = new Blob([JSON.stringify({nodes:safeNodes,edges},null,2)],{type:"application/json"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="weaveflow-motion-control.json"; a.click(); URL.revokeObjectURL(a.href);
  };
  const importFlow = async e => {
    const file=e.target.files?.[0]; if(!file)return;
    try { const j=JSON.parse(await file.text()); if(!Array.isArray(j.nodes)||!Array.isArray(j.edges))throw Error("Format tidak valid"); setNodes(j.nodes);setEdges(j.edges);setNotice("Workflow berhasil diimpor."); }
    catch(err){setNotice("Gagal impor: "+err.message);}
    e.target.value="";
  };
  const addAsset = kind => {
    const id=kind+"-"+Date.now();
    setNodes(ns=>[...ns,{id,type:"asset",position:{x:100+Math.random()*80,y:520+Math.random()*80},data:{kind,title:kind==="image"?"Image Input":"Video Input",fileName:"",preview:""}}]);
  };
  const run = async () => {
    setBusy(true);setResult("");
    const image=nodes.find(n=>n.type==="asset"&&n.data.kind==="image"&&n.data.fileObject);
    const video=nodes.find(n=>n.type==="asset"&&n.data.kind==="video"&&n.data.fileObject);
    if(!image||!video){setNotice("Pilih satu gambar karakter dan satu video referensi terlebih dahulu.");setBusy(false);return;}
    setNotice("Frontend siap, tetapi backend/API belum dikonfigurasi. Hubungkan endpoint fal.ai milikmu untuk menjalankan model.");
    setBusy(false);
  };
  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark"><Workflow size={20}/></div><div><b>WeaveFlow</b><small>AI NODE STUDIO</small></div></div><div className="top-actions"><button className="ghost" onClick={()=>importRef.current?.click()}><Upload size={16}/> Import JSON</button><input ref={importRef} hidden type="file" accept=".json,application/json" onChange={importFlow}/><button className="ghost" onClick={exportFlow}><Download size={16}/> Export</button><button className="run" onClick={run} disabled={busy}><Play size={15} fill="currentColor"/>{busy?"Menyiapkan…":"Run workflow"}</button></div></header>
    <main className="main">
      <aside className="sidebar"><div className="side-title">WORKFLOW</div><div className="workflow-name"><Workflow size={17}/> Motion Control Demo <span className="dot"/></div><div className="side-title">ADD NODE</div><button className="node-add" onClick={()=>addAsset("image")}><Image size={17}/> Image input <Plus size={15}/></button><button className="node-add" onClick={()=>addAsset("video")}><Video size={17}/> Video input <Plus size={15}/></button><div className="side-title">MODEL</div><div className="model-item"><BrainCircuit size={18}/><div><b>Kling Motion Control</b><small>Image + motion video</small></div></div><div className="side-note"><AlertCircle size={16}/> Model generation requires an authorized API key and may incur provider charges.</div></aside>
      <section className="workspace"><div className="canvas-toolbar"><span><span className="green-dot"/> Unsaved local workflow</span><span>Drag nodes · Connect handles · Select node to edit</span></div><div className="canvas"><ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} nodeTypes={nodeTypes} onNodeClick={onNodeClick} fitView proOptions={{hideAttribution:true}}><Background color="#344052" gap={22} size={1}/><MiniMap pannable zoomable/><Controls/></ReactFlow></div><div className="statusbar"><span>{notice}</span><span>{nodes.length} nodes · {edges.length} connections</span></div></section>
      <aside className="inspector"><div className="inspector-title"><Settings2 size={17}/> Inspector</div>{model?<><div className="inspector-kicker">MODEL SETTINGS</div><h3>Kling Motion Control</h3><label>Prompt</label><textarea value={model.data.prompt} onChange={e=>updateModel("prompt",e.target.value)}/><label>Version</label><select value={model.data.version} onChange={e=>updateModel("version",e.target.value)}><option>V2.6</option><option>V3.0</option></select><label>Model quality</label><select value={model.data.model} onChange={e=>updateModel("model",e.target.value)}><option>Standard</option><option>Pro</option></select><label>Character orientation</label><select value={model.data.orientation} onChange={e=>updateModel("orientation",e.target.value)}><option value="image">Image (max 10s)</option><option value="video">Video (max 30s)</option></select><label className="check"><input type="checkbox" checked={model.data.keepSound} onChange={e=>updateModel("keepSound",e.target.checked)}/> Keep original sound</label><div className="inspector-divider"/><div className="inspector-kicker">INPUT FILES</div>{nodes.filter(n=>n.type==="asset").map(n=><div className="upload-row" key={n.id}><div className="upload-icon">{n.data.kind==="image"?<Image size={17}/>:<Video size={17}/>}</div><div className="upload-info"><b>{n.data.title}</b><small>{n.data.fileName||"No file uploaded"}</small></div><button className="small" onClick={()=> (n.data.kind==="image"?imageRef:videoRef).current?.click()}>Choose</button><input hidden ref={n.data.kind==="image"?imageRef:videoRef} type="file" accept={n.data.kind==="image"?"image/*":"video/*"} onChange={e=>updateAsset(n.id,e.target.files?.[0])}/></div>)}</>:<p>Select a model node to edit settings.</p>}<div className="inspector-divider"/><div className="inspector-kicker">OUTPUT</div><div className="output-box">{result?<video controls src={result}/>:<div><Video size={25}/><span>Generated video will appear here</span><small>Connect an authorized generation backend to enable output.</small></div>}</div></aside>
    </main>
    <footer>WeaveFlow Starter · Workflow editor prototype · No provider credentials stored in browser</footer>
  </div>;
}
