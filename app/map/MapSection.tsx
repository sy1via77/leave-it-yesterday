"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  getDropEventPoolForNode,
  DROP_SECTION,
  LOTTERY_SECTION,
  MAP_POINTS,
  type DropEvent,
} from "./content";

type MapContentEntry = {
  name: string;
  description: string;
  value: string;
  feedback: string;
};

type MapContentPayload = {
  print: MapContentEntry;
  canteen: MapContentEntry;
  library: MapContentEntry;
  parking: MapContentEntry;
};

const POINT_CONTENT_KEY_BY_ID = {
  print: "print",
  canteen: "canteen",
  library: "library",
  passage: "parking",
} as const;

const POINT_NAME_FALLBACK_LABEL_BY_ID = {
  print: "打印点",
  canteen: "食堂",
  library: "图书馆",
  passage: "通道 / 单车区",
} as const;

type DropResult = {
  id: string;
  title: string;
  body: string;
};

type UploadStatus = "idle" | "uploading" | "previewReady" | "verified" | "dropped";
type NodeProofState = {
  uploadStatus: UploadStatus;
  imagePreview: string | null;
  hasVerified: boolean;
  hasDropped: boolean;
};

const DROP_EVENT_TRANSITION_MS = 640;
const LIGHT_FEEDBACK_CONFIRMATION = "这一次轻量，已经被记录。";
const DEFAULT_NODE_PROOF_STATE: NodeProofState = {
  uploadStatus: "idle",
  imagePreview: null,
  hasVerified: false,
  hasDropped: false,
};

export default function MapSection() {
  const panelTitleStyle = {
    fontFamily: '"CustomMixed", sans-serif',
  } as const;

  const panelTextStyle = {
    fontFamily: '"CustomMixed", sans-serif',
  } as const;

  const mapLabelStyle = {
    fontFamily: '"CustomMixed", sans-serif',
    fontWeight: 430,
  } as const;

  const [mapEntered, setMapEntered] = useState(false);
  const [selectedPointId, setSelectedPointId] = useState<string>(MAP_POINTS[0].id);
  const [dropResult, setDropResult] = useState<DropResult | null>(null);
  const [dropVisible, setDropVisible] = useState(false);
  const [isDrawingDropEvent, setIsDrawingDropEvent] = useState(false);
  const [dropEventInterimVisible, setDropEventInterimVisible] = useState(false);
  const [currentDrop, setCurrentDrop] = useState<DropEvent | null>(null);
  const [dropEventVisible, setDropEventVisible] = useState(false);
  const [nodeProofStates, setNodeProofStates] = useState<Record<string, NodeProofState>>({});
  const [mapContent, setMapContent] = useState<MapContentPayload | null>(null);
  const [pendingRippleHook, setPendingRippleHook] = useState<{
    pointId: string;
    dropId: string;
    timestamp: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadNodeIdRef = useRef<string | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  const selectedPoint = useMemo(
    () => MAP_POINTS.find((point) => point.id === selectedPointId) ?? MAP_POINTS[0],
    [selectedPointId]
  );
  const selectedNodeProof = nodeProofStates[selectedPointId] ?? DEFAULT_NODE_PROOF_STATE;
  const canOpenDrop = selectedNodeProof.hasVerified && !selectedNodeProof.hasDropped;

  const getNodeProofState = (nodeId: string): NodeProofState =>
    nodeProofStates[nodeId] ?? DEFAULT_NODE_PROOF_STATE;

  const revokeObjectUrl = (url: string | null) => {
    if (!url) {
      return;
    }
    URL.revokeObjectURL(url);
    objectUrlsRef.current.delete(url);
  };

  const updateNodeProofState = (
    nodeId: string,
    updater: (current: NodeProofState) => NodeProofState
  ) => {
    setNodeProofStates((prev) => {
      const current = prev[nodeId] ?? DEFAULT_NODE_PROOF_STATE;
      return {
        ...prev,
        [nodeId]: updater(current),
      };
    });
  };

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setMapEntered(true);
    });

    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadMapContent = async () => {
      try {
        const response = await fetch("/content参考/mapcontent.json");
        if (!response.ok) {
          return;
        }
        const payload = (await response.json()) as MapContentPayload;
        if (!cancelled) {
          setMapContent(payload);
        }
      } catch {
        // Keep existing fallback text when content file cannot be loaded.
      }
    };

    loadMapContent();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!pendingRippleHook) {
      return;
    }

    // Placeholder hook for future point ripple integration.
    // In the next step we can listen to this state and trigger a map ripple by pointId.
  }, [pendingRippleHook]);

  const handleSelectPoint = (pointId: string) => {
    setSelectedPointId(pointId);
    setDropResult(null);
    setDropVisible(false);
    setIsDrawingDropEvent(false);
    setDropEventInterimVisible(false);
    setCurrentDrop(null);
    setDropEventVisible(false);
    setPendingRippleHook(null);
  };

  const handleRelease = () => {
    const pool = selectedPoint.drops;
    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosenDrop = pool[randomIndex];

    setDropVisible(false);
    setIsDrawingDropEvent(false);
    setDropEventInterimVisible(false);
    setCurrentDrop(null);
    setDropEventVisible(false);
    setPendingRippleHook(null);
    setDropResult({
      id: `${selectedPoint.id}-${Date.now()}-${randomIndex}`,
      title: chosenDrop.title,
      body: chosenDrop.body,
    });

    requestAnimationFrame(() => {
      setDropVisible(true);
    });
  };

  const handleLotteryDraw = () => {
    if (isDrawingDropEvent || !canOpenDrop) {
      return;
    }

    setIsDrawingDropEvent(true);
    setDropEventInterimVisible(true);
    setDropEventVisible(false);
    setPendingRippleHook(null);
    const activeNodeId = selectedPoint.id;

    const timer = setTimeout(() => {
      const dropPool = getDropEventPoolForNode(activeNodeId);
      const randomIndex = Math.floor(Math.random() * dropPool.length);
      const nextDrop = dropPool[randomIndex];
      setCurrentDrop(nextDrop);
      setDropEventInterimVisible(false);
      setIsDrawingDropEvent(false);
      updateNodeProofState(activeNodeId, (current) => ({
        ...current,
        uploadStatus: "dropped",
        hasDropped: true,
      }));
      setPendingRippleHook({
        pointId: activeNodeId,
        dropId: nextDrop.id,
        timestamp: Date.now(),
      });

      requestAnimationFrame(() => {
        setDropEventVisible(true);
      });
    }, DROP_EVENT_TRANSITION_MS);

    return () => clearTimeout(timer);
  };

  const handleConfirmActionCompletion = () => {
    if (selectedNodeProof.uploadStatus === "verified" || selectedNodeProof.uploadStatus === "dropped") {
      return;
    }

    updateNodeProofState(selectedPoint.id, (current) => ({
      ...current,
      uploadStatus: current.imagePreview ? "previewReady" : "uploading",
      hasVerified: false,
      hasDropped: false,
    }));
  };

  const handleOpenFilePicker = () => {
    pendingUploadNodeIdRef.current = selectedPoint.id;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleProofFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const targetNodeId = pendingUploadNodeIdRef.current ?? selectedPoint.id;
    const previewUrl = URL.createObjectURL(file);
    objectUrlsRef.current.add(previewUrl);

    updateNodeProofState(targetNodeId, (current) => {
      revokeObjectUrl(current.imagePreview);
      return {
        ...current,
        uploadStatus: "previewReady",
        imagePreview: previewUrl,
        hasVerified: false,
        hasDropped: false,
      };
    });
    pendingUploadNodeIdRef.current = null;
  };

  const handleResetProofPreview = () => {
    updateNodeProofState(selectedPoint.id, (current) => {
      revokeObjectUrl(current.imagePreview);
      return {
        ...current,
        uploadStatus: "uploading",
        imagePreview: null,
        hasVerified: false,
        hasDropped: false,
      };
    });
  };

  const handleRetryProofSelection = () => {
    handleResetProofPreview();
    pendingUploadNodeIdRef.current = selectedPoint.id;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleConfirmProofSubmit = () => {
    if (selectedNodeProof.uploadStatus !== "previewReady") {
      return;
    }

    setCurrentDrop(null);
    setDropEventVisible(false);
    setPendingRippleHook(null);
    updateNodeProofState(selectedPoint.id, (current) => ({
      ...current,
      uploadStatus: "verified",
      hasVerified: true,
      hasDropped: false,
    }));
  };

  const getPointContent = (pointId: string) => {
    const fallbackPoint = MAP_POINTS.find((point) => point.id === pointId);
    const contentKey = POINT_CONTENT_KEY_BY_ID[pointId as keyof typeof POINT_CONTENT_KEY_BY_ID];
    const source = contentKey ? mapContent?.[contentKey] : undefined;
    return {
      name:
        source?.name ??
        fallbackPoint?.name ??
        POINT_NAME_FALLBACK_LABEL_BY_ID[pointId as keyof typeof POINT_NAME_FALLBACK_LABEL_BY_ID] ??
        "",
      description: source?.description ?? fallbackPoint?.scene ?? "",
      value: source?.value ?? "",
      feedback: source?.feedback ?? "",
    };
  };

  const selectedPointContent = getPointContent(selectedPoint.id);

  return (
    <section
      className={`relative min-h-screen text-black px-4 sm:px-6 lg:px-8 xl:px-10 pt-3 sm:pt-4 lg:pt-3 pb-4 sm:pb-5 transition duration-700 ease-out ${
        mapEntered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
      }`}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "url('/images/mapbg.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(246, 250, 247, 0.78) 0%, rgba(241, 247, 243, 0.74) 55%, rgba(245, 250, 247, 0.8) 100%)",
        }}
      />

      <div className="relative z-10 h-full flex flex-col">
      <h1
        className="text-[clamp(1.9rem,3vw,2.45rem)] font-semibold mb-2 sm:mb-3 lg:mb-2 text-[#171917] leading-[1.14] tracking-[0.012em] shrink-0"
        style={panelTitleStyle}
      >
        浙大轻量地图
      </h1>

      <div className="grid lg:grid-cols-[1.55fr_1fr] gap-4 lg:gap-5 xl:gap-6 flex-1 min-h-0 lg:h-[clamp(520px,74vh,720px)]">
        <div
          className="bg-[#edf2ec] border border-[#d8e0d7] relative p-5 sm:p-6 lg:p-6 xl:p-7 overflow-hidden isolate shadow-[0_16px_30px_rgba(82,97,76,0.08)] h-[clamp(500px,66vh,700px)] lg:h-full"
          style={{ borderRadius: "30px 27px 29px 26px" }}
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: "url('/images/地图底图.png')",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              backgroundSize: "cover",
              filter: "saturate(1.08) contrast(1.06)",
              transform: "scale(1.012)",
              transformOrigin: "center",
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(180deg, rgba(244,248,243,0.08) 0%, rgba(237,244,236,0) 36%, rgba(233,240,232,0.14) 100%)",
              boxShadow: "inset 0 -28px 48px rgba(126, 145, 122, 0.12)",
            }}
          />

          <p
            className="relative z-10 text-[clamp(0.92rem,1vw,1rem)] leading-[1.42] tracking-[0.01em] text-gray-500 mb-4 lg:mb-5"
            style={panelTextStyle}
          >
            校园路径示意图（点击点位）
          </p>

          {MAP_POINTS.map((point) => {
            const isActive = point.id === selectedPointId;
            return (
              <button
                key={point.id}
                type="button"
                onClick={() => handleSelectPoint(point.id)}
                aria-label={`选择${point.name}`}
                className={`absolute z-10 w-3.5 h-3.5 rounded-full transition cursor-pointer ${
                  isActive
                    ? "bg-[#1f2520] ring-4 ring-[#1f2520]/12 scale-110"
                    : "bg-[#252b27]/85 hover:bg-[#1d221f]"
                }`}
                style={point.position}
              />
            );
          })}

          <p
            className="absolute z-10 text-[clamp(0.78rem,0.84vw,0.9rem)] leading-[1.28] tracking-[0.008em] text-[#4d5850]"
            style={{ ...mapLabelStyle, top: "61.1%", left: "69.2%" }}
          >
            {getPointContent("library").name}
          </p>
          <p
            className="absolute z-10 text-[clamp(0.78rem,0.84vw,0.9rem)] leading-[1.28] tracking-[0.008em] text-[#4d5850]"
            style={{ ...mapLabelStyle, top: "27.1%", left: "59.0%" }}
          >
            {getPointContent("print").name}
          </p>
          <p
            className="absolute z-10 text-[clamp(0.78rem,0.84vw,0.9rem)] leading-[1.28] tracking-[0.008em] text-[#4d5850]"
            style={{ ...mapLabelStyle, top: "34.0%", left: "70.2%" }}
          >
            {getPointContent("canteen").name}
          </p>
          <p
            className="absolute z-10 text-[clamp(0.78rem,0.84vw,0.9rem)] leading-[1.28] tracking-[0.008em] text-[#4d5850]"
            style={{ ...mapLabelStyle, top: "71.2%", left: "57.2%" }}
          >
            {getPointContent("passage").name}
          </p>
        </div>

        <div
          className="bg-[#fcfdfb] border border-[#dde4dd] shadow-[0_14px_28px_rgba(83,101,78,0.06)] p-[clamp(1.1rem,1.7vw,1.95rem)] h-[clamp(500px,66vh,700px)] lg:h-full flex flex-col justify-between min-h-0"
          style={{ borderRadius: "29px 27px 30px 25px" }}
        >
          <div>
            <p
              className="text-[clamp(0.92rem,1vw,1rem)] leading-[1.38] text-gray-400 mb-2.5"
              style={panelTextStyle}
            >
              节点说明
            </p>
            <h2
              className="text-[clamp(2.1rem,3.1vw,2.6rem)] font-semibold mb-3.5 leading-[1.14] tracking-[0.012em]"
              style={panelTitleStyle}
            >
              {selectedPointContent.name}
            </h2>
            <p
              className="text-gray-600 leading-[1.65] mb-3.5 text-[clamp(1.02rem,1.2vw,1.14rem)] whitespace-pre-line"
              style={panelTextStyle}
            >
              {selectedPointContent.description}
            </p>
            <p
              className="text-[clamp(0.92rem,1vw,1rem)] leading-[1.45] text-gray-500 mb-4.5"
              style={panelTextStyle}
            >
              {selectedPointContent.value ? `轻量值：${selectedPointContent.value}` : selectedPoint.hint}
            </p>

            <div className="min-h-[82px] transition">
              {!dropResult ? (
                <button
                  type="button"
                  onClick={handleRelease}
                  className="w-full px-6 py-3.5 rounded-full bg-black text-white text-[clamp(1.02rem,1.15vw,1.1rem)] font-medium leading-[1.2] tracking-[0.012em] hover:opacity-85 transition"
                  style={panelTextStyle}
                >
                  {selectedPoint.buttonText}
                </button>
              ) : (
                <>
                  <p
                    className="text-[clamp(0.88rem,0.95vw,0.96rem)] leading-[1.3] text-gray-400 mb-2"
                    style={panelTextStyle}
                  >
                    {DROP_SECTION.title}
                  </p>
                  <div
                    key={dropResult.id}
                    className={`border border-gray-200 bg-[#FCFCFB] p-3.5 transition duration-500 ease-out ${
                      dropVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                    }`}
                    style={{ borderRadius: "18px 16px 17px 15px" }}
                  >
                    <p
                      className="text-[clamp(0.88rem,0.95vw,0.96rem)] leading-[1.3] text-gray-500 mb-1.5"
                      style={panelTextStyle}
                    >
                      {dropResult.title}
                    </p>
                    <p
                      className="text-[clamp(0.98rem,1.1vw,1.08rem)] text-gray-700 leading-[1.54] whitespace-pre-line"
                      style={panelTextStyle}
                    >
                      {selectedPointContent.feedback || dropResult.body}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="pt-4.5 border-t border-gray-200 mt-3.5">
            <div className="transition-opacity duration-300 opacity-100">
              <p
                className="text-[clamp(0.88rem,0.95vw,0.96rem)] leading-[1.3] text-gray-400 mb-1.5"
                style={panelTextStyle}
              >
                {LOTTERY_SECTION.title}
              </p>
              <p
                className="text-[clamp(0.9rem,1vw,1rem)] leading-[1.38] text-gray-500 mb-2.5"
                style={panelTextStyle}
              >
                {LOTTERY_SECTION.body}
              </p>

              <button
                type="button"
                onClick={handleConfirmActionCompletion}
                disabled={
                  selectedNodeProof.uploadStatus === "verified" ||
                  selectedNodeProof.uploadStatus === "dropped"
                }
                className="w-full px-6 py-3 rounded-full border border-gray-300 text-[clamp(0.98rem,1.1vw,1.06rem)] font-medium leading-[1.2] tracking-[0.01em] text-gray-600 hover:bg-gray-50 transition disabled:opacity-60 disabled:cursor-not-allowed mb-2.5"
                style={panelTextStyle}
              >
                {selectedNodeProof.uploadStatus === "verified" ||
                selectedNodeProof.uploadStatus === "dropped"
                  ? "已提交完成证明"
                  : "我已完成这次轻量动作"}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleProofFileChange}
              />

              {(selectedNodeProof.uploadStatus === "uploading" ||
                selectedNodeProof.uploadStatus === "previewReady") && (
                <div
                  className="mb-2.5 rounded-[18px] border border-[#d5ddd4] bg-[#f7faf7] px-3 py-3"
                  style={panelTextStyle}
                >
                  <p className="text-[clamp(0.9rem,0.98vw,0.98rem)] text-[#5a665d] mb-1.5">
                    上传一张此刻的记录
                  </p>
                  <p className="text-[clamp(0.82rem,0.9vw,0.9rem)] text-[#7c887f] leading-[1.35] mb-2.5">
                    用一张照片，确认你刚刚完成了这个轻量动作。
                  </p>

                  {selectedNodeProof.uploadStatus === "previewReady" &&
                  selectedNodeProof.imagePreview ? (
                    <div className="space-y-2.5">
                      <div className="rounded-[14px] border border-[#d7ded7] bg-white p-2">
                        <img
                          src={selectedNodeProof.imagePreview}
                          alt="上传预览"
                          className="w-full h-[132px] object-cover rounded-[10px]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleRetryProofSelection}
                          className="px-3 py-2 rounded-full border border-[#c9d3c9] text-[clamp(0.86rem,0.92vw,0.94rem)] text-[#607066] hover:bg-[#edf3ee] transition"
                        >
                          重新选择
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmProofSubmit}
                          className="px-3 py-2 rounded-full bg-[#2f3a33] text-[clamp(0.86rem,0.92vw,0.94rem)] text-white hover:opacity-90 transition"
                        >
                          确认提交
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOpenFilePicker}
                      className="w-full px-4 py-2.5 rounded-full border border-[#c8d2c9] text-[clamp(0.88rem,0.95vw,0.96rem)] text-[#5d6b63] hover:bg-[#eef4ef] transition"
                    >
                      拍照/上传图片
                    </button>
                  )}
                </div>
              )}

              {(selectedNodeProof.uploadStatus === "verified" ||
                selectedNodeProof.uploadStatus === "dropped") && (
                <div
                  className="mb-2.5 rounded-[14px] border border-[#d8e0d8] bg-[#f8fbf8] px-3 py-2"
                  style={panelTextStyle}
                >
                  <p className="text-[clamp(0.84rem,0.9vw,0.92rem)] text-[#68766d] leading-[1.35]">
                    {selectedNodeProof.uploadStatus === "dropped"
                      ? "这次动作已被记录"
                      : "已收到这次轻量证明"}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={handleLotteryDraw}
                disabled={isDrawingDropEvent || !canOpenDrop}
                className="w-full px-6 py-3 rounded-full border border-gray-300 text-[clamp(0.98rem,1.1vw,1.06rem)] font-medium leading-[1.2] tracking-[0.01em] text-gray-600 hover:bg-gray-50 transition disabled:opacity-60 disabled:cursor-not-allowed"
                style={panelTextStyle}
              >
                {!selectedNodeProof.hasVerified
                  ? "完成上传证明后开启掉落"
                  : selectedNodeProof.hasDropped
                    ? "本次掉落已完成"
                    : isDrawingDropEvent
                      ? LOTTERY_SECTION.drawingText
                      : "开启本次掉落"}
              </button>

              {(isDrawingDropEvent ||
                selectedNodeProof.uploadStatus === "verified" ||
                selectedNodeProof.uploadStatus === "dropped") && (
                <p
                  className="text-[clamp(0.86rem,0.92vw,0.94rem)] leading-[1.3] text-gray-400 mt-2"
                  style={panelTextStyle}
                >
                  {isDrawingDropEvent
                    ? "本次轻量已记录"
                    : selectedNodeProof.uploadStatus === "dropped"
                      ? LOTTERY_SECTION.note
                      : "已收到这次轻量证明"}
                </p>
              )}

              <div className="mt-2.5 min-h-[84px]">
                {dropEventInterimVisible && (
                  <div
                    className="border border-gray-200 bg-white/88 p-3 transition duration-500 ease-out"
                    style={{
                      borderRadius: "14px 16px 13px 15px",
                      opacity: 1,
                      transform: "translateY(-2px)",
                    }}
                  >
                    <p
                      className="text-[clamp(0.88rem,0.94vw,0.95rem)] text-gray-500 leading-[1.35]"
                      style={panelTextStyle}
                    >
                      正在生成本次掉落
                    </p>
                  </div>
                )}

                {currentDrop && (
                  <div
                    key={`${currentDrop.id}-${selectedPoint.id}`}
                    className="border border-gray-200 bg-white p-3 transition duration-500 ease-out"
                    style={{
                      borderRadius: "14px 16px 13px 15px",
                      opacity: dropEventVisible ? 1 : 0,
                      transform: dropEventVisible ? "translateY(0)" : "translateY(-6px)",
                    }}
                  >
                    <p
                      className="text-[clamp(0.84rem,0.9vw,0.92rem)] text-gray-400 mb-1 leading-[1.3]"
                      style={panelTextStyle}
                    >
                      {currentDrop.title}
                    </p>
                    <p
                      className="text-[clamp(0.94rem,1.04vw,1.02rem)] text-gray-600 leading-[1.42]"
                      style={panelTextStyle}
                    >
                      {LIGHT_FEEDBACK_CONFIRMATION}
                    </p>
                  </div>
                )}
              </div>

              {currentDrop && (
                <p
                  className="text-[clamp(0.84rem,0.9vw,0.92rem)] text-gray-400 mt-2 leading-[1.32]"
                  style={panelTextStyle}
                >
                  已记录至本节点 · 轻量累计 +1
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
