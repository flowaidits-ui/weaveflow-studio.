
import React, { useCallback, useRef, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  addEdge,
  useEdgesState,
  useNodesState
} from "reactflow";

import {
  Image,
  Video,
  BrainCircuit,
  Download,
  Upload,
  Play,
  Plus,
  Settings2,
  Workflow,
  AlertCircle
} from "lucide-react";

import "reactflow/dist/style.css";

const initialNodes = [
  {
    id: "image-1",
    type: "asset",
    position: { x: 80, y: 100 },
    data: {
      kind: "image",
      title: "Character Image",
      fileName: "",
      preview: "",
      fileObject: null,
      image_url: ""
    }
  },
  {
    id: "video-1",
    type: "asset",
    position: { x: 80, y: 340 },
    data: {
      kind: "video",
      title: "Motion Reference",
      fileName: "",
      preview: "",
      fileObject: null,
      video_url: ""
    }
  },
  {
    id: "kling-1",
    type: "kling",
    position: { x: 440, y: 190 },
    data: {
      title: "Kling Motion Control",
      version: "V2.6",
      model: "Standard",
      orientation: "video",
      keepSound: true,
      prompt:
        "Transfer the movements from the reference video to the character in the image. Preserve the character identity and outfit."
    }
  }
];

const initialEdges = [
  {
    id: "e1",
    source: "image-1",
    target: "kling-1",
    sourceHandle: "out",
    targetHandle: "image"
  },
  {
    id: "e2",
    source: "video-1",
    target: "kling-1",
    sourceHandle: "out",
    targetHandle: "video"
  }
];

function AssetNode({ data }) {
  const Icon = data.kind === "image" ? Image : Video;

  return (
    <div className="node asset-node">
      <Handle
        type="source"
        position={Position.Right}
        id="out"
      />

      <div className="node-head">
        <Icon size={17} />
        <b>{data.title}</b>
        <span className="pill">INPUT</span>
      </div>

      <div className="asset-preview">
        {data.preview ? (
          <img src={data.preview} alt="preview" />
        ) : (
          <div className="placeholder">
            <Icon size={28} />
            <span>
              {data.kind === "image"
                ? "Upload character image"
                : "Upload motion video"}
            </span>
          </div>
        )}
      </div>

      <div className="filename">
        {data.fileName || "Belum ada file dipilih"}
      </div>

      <div className="handle-hint">Output: file</div>
    </div>
  );
}

function KlingNode({ data }) {
  return (
    <div className="node kling-node">
      <Handle
        type="target"
        position={Position.Left}
        id="image"
        style={{ top: "32%" }}
      />

      <Handle
        type="target"
        position={Position.Left}
        id="video"
        style={{ top: "57%" }}
      />

      <Handle
        type="source"
        position={Position.Right}
        id="result"
      />

      <div className="node-head">
        <BrainCircuit size={18} />
        <b>{data.title}</b>
        <span className="pill red">MODEL</span>
      </div>

      <div className="model-sub">
        fal.ai · Motion transfer
      </div>

      <div className="node-field">
        <label>Prompt</label>
        <div className="fake-input">{data.prompt}</div>
      </div>

      <div className="two-fields">
        <div>
          <label>Version</label>
          <strong>{data.version}</strong>
        </div>
        <div>
          <label>Model</label>
          <strong>{data.model}</strong>
        </div>
      </div>

      <div className="two-fields">
        <div>
          <label>Orientation</label>
          <strong>{data.orientation}</strong>
        </div>
        <div>
          <label>Keep sound</label>
          <strong>{data.keepSound ? "On" : "Off"}</strong>
        </div>
      </div>

      <div className="handle-hint">
        Inputs: image + video · Output: result
      </div>
    </div>
  );
}

const nodeTypes = {
  asset: AssetNode,
  kling: KlingNode
};

export default function App() {
  const [nodes, setNodes, onNodesChange] =
    useNodesState(initialNodes);

  const [edges, setEdges, onEdgesChange] =
    useEdgesState(initialEdges);

  const [selected, setSelected] = useState("kling-1");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(
    "Workflow siap. Upload gambar dan video referensi."
  );
  const [result, setResult] = useState("");

  const imageRef = useRef({});
  const videoRef = useRef({});
  const importRef = useRef(null);

  const model =
    nodes.find(
      n => n.id === selected && n.type === "kling"
    ) || nodes.find(n => n.type === "kling");

  const updateModel = (key, value) => {
    setNodes(current =>
      current.map(n =>
        n.type === "kling"
          ? {
              ...n,
              data: {
                ...n.data,
                [key]: value
              }
            }
          : n
      )
    );
  };

  const onConnect = useCallback(
    params =>
      setEdges(current =>
        addEdge(
          {
            ...params,
            animated: true
          },
          current
        )
      ),
    [setEdges]
  );

  const updateAsset = (id, file) => {
    if (!file) return;

    const preview = URL.createObjectURL(file);

    setNodes(current =>
      current.map(n =>
        n.id === id
          ? {
              ...n,
              data: {
                ...n.data,
                fileName: file.name,
                preview,
                fileObject: file,
                image_url: "",
                video_url: ""
              }
            }
          : n
      )
    );

    setNotice(`${file.name} siap diunggah.`);
  };

  const uploadToCloudinary = async (file, resourceType) => {
    const signResponse = await fetch("/api/upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        resource_type: resourceType
      })
    });

    const signatureData = await signResponse.json();

    if (!signResponse.ok) {
      throw new Error(
        signatureData.error ||
        "Gagal membuat tanda tangan upload."
      );
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append("api_key", signatureData.api_key);
    formData.append("timestamp", signatureData.timestamp);
    formData.append("folder", signatureData.folder);
    formData.append("signature", signatureData.signature);

    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${signatureData.cloud_name}/${resourceType}/upload`,
      {
        method: "POST",
        body: formData
      }
    );

    const uploadData = await uploadResponse.json();

    if (!uploadResponse.ok) {
      throw new Error(
        uploadData.error?.message ||
        "Upload Cloudinary gagal."
      );
    }

    if (!uploadData.secure_url) {
      throw new Error("URL file tidak ditemukan.");
    }

    return uploadData.secure_url;
  };

  const uploadFiles = async () => {
    if (busy) return;

    const image = nodes.find(
      n =>
        n.type === "asset" &&
        n.data.kind === "image" &&
        n.data.fileObject
    );

    const video = nodes.find(
      n =>
        n.type === "asset" &&
        n.data.kind === "video" &&
        n.data.fileObject
    );

    if (!image || !video) {
      setNotice("Pilih gambar dan video terlebih dahulu.");
      return;
    }

    setBusy(true);

    try {
      let imageUrl = image.data.image_url;
      let videoUrl = video.data.video_url;

      if (!imageUrl) {
        setNotice("Mengunggah gambar...");
        imageUrl = await uploadToCloudinary(
          image.data.fileObject,
          "image"
        );
      }

      if (!videoUrl) {
        setNotice("Mengunggah video...");
        videoUrl = await uploadToCloudinary(
          video.data.fileObject,
          "video"
        );
      }

      setNodes(current =>
        current.map(n => {
          if (n.id === image.id) {
            return {
              ...n,
              data: { ...n.data, image_url: imageUrl }
            };
          }

          if (n.id === video.id) {
            return {
              ...n,
              data: { ...n.data, video_url: videoUrl }
            };
          }

          return n;
        })
      );

      setNotice(
        "Upload berhasil! Gambar dan video tersimpan di Cloudinary."
      );
    } catch (error) {
      setNotice("Upload gagal: " + error.message);
    } finally {
      setBusy(false);
    }
  };

  const run = async () => {
    if (busy) return;

    const image = nodes.find(
      n =>
        n.type === "asset" &&
        n.data.kind === "image" &&
        n.data.image_url
    );

    const video = nodes.find(
      n =>
        n.type === "asset" &&
        n.data.kind === "video" &&
        n.data.video_url
    );

    if (!image || !video) {
      setNotice("Upload gambar dan video terlebih dahulu.");
      return;
    }

    setBusy(true);
    setResult("");

    try {
      setNotice("Mengirim permintaan ke Kling...");

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          image_url: image.data.image_url,
          video_url: video.data.video_url,
          prompt: model?.data.prompt || "",
          keep_original_sound: model?.data.keepSound ?? true,
          character_orientation:
            model?.data.orientation || "video"
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Permintaan Kling gagal.");
      }

      setNotice(
        "Permintaan diterima. Request ID: " +
        (data.request_id || "tidak tersedia")
      );
    } catch (error) {
      setNotice("Generate gagal: " + error.message);
    } finally {
      setBusy(false);
    }
  };

  const exportFlow = () => {
    const safeNodes = nodes.map(({ data, ...node }) => ({
      ...node,
      data: {
        ...data,
        fileObject: undefined,
        preview: undefined
      }
    }));

    const blob = new Blob(
      [
        JSON.stringify(
          { nodes: safeNodes, edges },
          null,
          2
        )
      ],
      { type: "application/json" }
    );

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "weaveflow-motion-control.json";
    link.click();

    URL.revokeObjectURL(link.href);
  };

  const importFlow = async event => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = JSON.parse(await file.text());

      if (
        !Array.isArray(data.nodes) ||
        !Array.isArray(data.edges)
      ) {
        throw new Error("Format workflow tidak valid.");
      }

      setNodes(data.nodes);
      setEdges(data.edges);
      setNotice("Workflow berhasil diimpor.");
    } catch (error) {
      setNotice("Gagal impor: " + error.message);
    }

    event.target.value = "";
  };

  const addAsset = kind => {
    const id = kind + "-" + Date.now();

    setNodes(current => [
      ...current,
      {
        id,
        type: "asset",
        position: { x: 100, y: 520 },
        data: {
          kind,
          title:
            kind === "image" ? "Image Input" : "Video Input",
          fileName: "",
          preview: "",
          fileObject: null,
          image_url: "",
          video_url: ""
        }
      }
    ]);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Workflow size={20} />
          </div>
          <div>
            <b>WeaveFlow</b>
            <small>AI NODE STUDIO</small>
          </div>
        </div>

        <div className="top-actions">
          <button
            className="ghost"
            onClick={() => importRef.current?.click()}
          >
            <Upload size={16} /> Import JSON
          </button>

          <input
            ref={importRef}
            hidden
            type="file"
            accept=".json,application/json"
            onChange={importFlow}
          />

          <button className="ghost" onClick={exportFlow}>
            <Download size={16} /> Export
          </button>

          <button
            className="ghost"
            onClick={uploadFiles}
            disabled={busy}
          >
            <Upload size={16} />
            {busy ? "Mengunggah..." : "Upload Files"}
          </button>

          <button
            className="run"
            onClick={run}
            disabled={busy}
          >
            <Play size={15} fill="currentColor" />
            Generate Video
          </button>
        </div>
      </header>

      <main className="main">
        <aside className="sidebar">
          <div className="side-title">WORKFLOW</div>

          <div className="workflow-name">
            <Workflow size={17} />
            Motion Control Demo
            <span className="dot" />
          </div>

          <div className="side-title">ADD NODE</div>

          <button
            className="node-add"
            onClick={() => addAsset("image")}
          >
            <Image size={17} />
            Image input
            <Plus size={15} />
          </button>

          <button
            className="node-add"
            onClick={() => addAsset("video")}
          >
            <Video size={17} />
            Video input
            <Plus size={15} />
          </button>

          <div className="side-title">MODEL</div>

          <div className="model-item">
            <BrainCircuit size={18} />
            <div>
              <b>Kling Motion Control</b>
              <small>Image + motion video</small>
            </div>
          </div>

          <div className="side-note">
            <AlertCircle size={16} />
            Generation menggunakan saldo fal.ai dan Cloudinary memiliki batas penggunaan.
          </div>
        </aside>

        <section className="workspace">
          <div className="canvas-toolbar">
            <span>
              <span className="green-dot" />
              Workflow editor
            </span>
            <span>
              Drag nodes · Connect handles · Select node to edit
            </span>
          </div>

          <div className="canvas">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              nodeTypes={nodeTypes}
              onNodeClick={(_, node) => setSelected(node.id)}
              fitView
              proOptions={{ hideAttribution: true }}
            >
              <Background
                color="#344052"
                gap={22}
                size={1}
              />
              <MiniMap pannable zoomable />
              <Controls />
            </ReactFlow>
          </div>

          <div className="statusbar">
            <span>{notice}</span>
            <span>
              {nodes.length} nodes · {edges.length} connections
            </span>
          </div>
        </section>

        <aside className="inspector">
          <div className="inspector-title">
            <Settings2 size={17} />
            Inspector
          </div>

          {model ? (
            <>
              <div className="inspector-kicker">
                MODEL SETTINGS
              </div>

              <h3>Kling Motion Control</h3>

              <label>Prompt</label>
              <textarea
                value={model.data.prompt}
                onChange={e =>
                  updateModel("prompt", e.target.value)
                }
              />

              <label>Version</label>
              <select
                value={model.data.version}
                onChange={e =>
                  updateModel("version", e.target.value)
                }
              >
                <option>V2.6</option>
              </select>

              <label>Model quality</label>
              <select
                value={model.data.model}
                onChange={e =>
                  updateModel("model", e.target.value)
                }
              >
                <option>Standard</option>
              </select>

              <label>Character orientation</label>
              <select
                value={model.data.orientation}
                onChange={e =>
                  updateModel("orientation", e.target.value)
                }
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>

              <label className="check">
                <input
                  type="checkbox"
                  checked={model.data.keepSound}
                  onChange={e =>
                    updateModel("keepSound", e.target.checked)
                  }
                />
                Keep original sound
              </label>

              <div className="inspector-divider" />

              <div className="inspector-kicker">
                INPUT FILES
              </div>

              {nodes
                .filter(n => n.type === "asset")
                .map(n => (
                  <div className="upload-row" key={n.id}>
                    <div className="upload-icon">
                      {n.data.kind === "image" ? (
                        <Image size={17} />
                      ) : (
                        <Video size={17} />
                      )}
                    </div>

                    <div className="upload-info">
                      <b>{n.data.title}</b>
                      <small>
                        {n.data.fileName || "No file uploaded"}
                      </small>
                    </div>

                    <button
                      className="small"
                      onClick={() => {
                        const refs =
                          n.data.kind === "image"
                            ? imageRef
                            : videoRef;

                        refs.current[n.id]?.click();
                      }}
                    >
                      Choose
                    </button>

                    <input
                      hidden
                      ref={element => {
                        const refs =
                          n.data.kind === "image"
                            ? imageRef
                            : videoRef;

                        refs.current[n.id] = element;
                      }}
                      type="file"
                      accept={
                        n.data.kind === "image"
                          ? "image/*"
                          : "video/*"
                      }
                      onChange={e =>
                        updateAsset(
                          n.id,
                          e.target.files?.[0]
                        )
                      }
                    />
                  </div>
                ))}
            </>
          ) : (
            <p>Select a model node to edit settings.</p>
          )}

          <div className="inspector-divider" />

          <div className="inspector-kicker">OUTPUT</div>

          <div className="output-box">
            {result ? (
              <video controls src={result} />
            ) : (
              <div>
                <Video size={25} />
                <span>Generated video will appear here</span>
                <small>
                  Hasil video belum ditampilkan otomatis.
                </small>
              </div>
            )}
          </div>
        </aside>
      </main>

      <footer>
        WeaveFlow · AI Node Studio · K
