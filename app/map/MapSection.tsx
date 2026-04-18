"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  DROP_SECTION,
  LOTTERY_SECTION,
  MAP_POINTS,
} from "./content";
import MapPageBackground from "./MapPageBackground";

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
type RewardOutcomeType = "none" | "seed-paper" | "pin" | "bag";
type RewardOutcome = {
  type: RewardOutcomeType;
  title: string;
  name?: string;
  text: string;
  redeemCode?: string;
};

type NodeProofState = {
  uploadStatus: UploadStatus;
  imagePreview: string | null;
  hasVerified: boolean;
  hasDropped: boolean;
  rewardOutcome: RewardOutcome | null;
};

const DEFAULT_NODE_PROOF_STATE: NodeProofState = {
  uploadStatus: "idle",
  imagePreview: null,
  hasVerified: false,
  hasDropped: false,
  rewardOutcome: null,
};

const generateCode = () => {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
};

const drawRewardOutcome = (): RewardOutcome => {
  const roll = Math.random();
  if (roll < 0.233) {
    const redeemCode = `LY-${generateCode()}`;
    return {
      type: "seed-paper",
      title: "今天，世界也回应了你一下",
      name: "项目定制种子纸",
      text: "一张会发芽的纸，它不会停在今天",
      redeemCode,
    };
  }
  if (roll < 0.333) {
    const redeemCode = `LY-${generateCode()}`;
    return {
      type: "pin",
      title: "今天，世界也回应了你一下",
      name: "地球和小猫胸针",
      text: "一枚小小的陪伴，会跟着你走一段路",
      redeemCode,
    };
  }
  if (roll < 0.5) {
    const redeemCode = `LY-${generateCode()}`;
    return {
      type: "bag",
      title: "今天，世界也回应了你一下",
      name: "项目定制可重复使用购物袋",
      text: "一个可以被反复带走的东西，会陪你很多次往返",
      redeemCode,
    };
  }
  return {
    type: "none",
    title: "这一次，没有掉落",
    text: "但世界轻了一点",
  };
};

export default function MapSection() {
  const panelTitleStyle = {
    fontFamily: '"CustomMixed", sans-serif',
  } as const;

  const panelTextStyle = {
    fontFamily: '"CustomMixed", sans-serif',
  } as const;

  const [mapEntered, setMapEntered] = useState(false);
  const [selectedPointId, setSelectedPointId] = useState<string>(MAP_POINTS[0].id);
  const [dropResult, setDropResult] = useState<DropResult | null>(null);
  const [dropVisible, setDropVisible] = useState(false);
  const [nodeProofStates, setNodeProofStates] = useState<Record<string, NodeProofState>>({});
  const [mapContent, setMapContent] = useState<MapContentPayload | null>(null);
  const [sessionStats, setSessionStats] = useState({ count: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadNodeIdRef = useRef<string | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  const selectedPoint = useMemo(
    () => MAP_POINTS.find((point) => point.id === selectedPointId) ?? MAP_POINTS[0],
    [selectedPointId]
  );
  const selectedNodeProof = nodeProofStates[selectedPointId] ?? DEFAULT_NODE_PROOF_STATE;
  const flowState: "drop" | "upload" | "done" =
    selectedNodeProof.uploadStatus === "idle"
      ? "drop"
      : selectedNodeProof.uploadStatus === "uploading" || selectedNodeProof.uploadStatus === "previewReady"
        ? "upload"
        : "done";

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

  const getNodeWeight = (pointId: string) => {
    const fallbackWeightByPointId: Record<string, number> = {
      print: 5,
      canteen: 100,
      library: 10,
      passage: 50,
    };
    const contentKey = POINT_CONTENT_KEY_BY_ID[pointId as keyof typeof POINT_CONTENT_KEY_BY_ID];
    const rawValue = (contentKey ? mapContent?.[contentKey]?.value : "") ?? "";
    const matched = rawValue.match(/(\d+(?:\.\d+)?)/);
    if (matched) {
      return Number(matched[1]);
    }
    return fallbackWeightByPointId[pointId] ?? 0;
  };

  const recordSessionStats = (weight: number) => {
    if (typeof window === "undefined") {
      return;
    }
    const count = Number(window.sessionStorage.getItem("count") || 0);
    const total = Number(window.sessionStorage.getItem("total") || 0);
    const nextCount = count + 1;
    const nextTotal = total + weight;
    window.sessionStorage.setItem("count", String(nextCount));
    window.sessionStorage.setItem("total", String(nextTotal));
    setSessionStats({ count: nextCount, total: nextTotal });
  };

  const clearSessionStats = () => {
    if (typeof window === "undefined") {
      return;
    }
    window.sessionStorage.removeItem("count");
    window.sessionStorage.removeItem("total");
    setSessionStats({ count: 0, total: 0 });
  };

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setMapEntered(true);
    });

    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.sessionStorage.clear();
    setSessionStats({ count: 0, total: 0 });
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

  const handleSelectPoint = (pointId: string) => {
    setSelectedPointId(pointId);
    setDropResult(null);
    setDropVisible(false);
  };

  const handleRelease = () => {
    const pool = selectedPoint.drops;
    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosenDrop = pool[randomIndex];

    setDropVisible(false);
    setDropResult({
      id: `${selectedPoint.id}-${Date.now()}-${randomIndex}`,
      title: chosenDrop.title,
      body: chosenDrop.body,
    });

    requestAnimationFrame(() => {
      setDropVisible(true);
    });
  };

  const handleConfirmActionCompletion = () => {
    if (selectedNodeProof.uploadStatus === "verified" || selectedNodeProof.uploadStatus === "dropped") {
      return;
    }
    recordSessionStats(getNodeWeight(selectedPoint.id));

    updateNodeProofState(selectedPoint.id, (current) => ({
      ...current,
      uploadStatus: current.imagePreview ? "previewReady" : "uploading",
      hasVerified: false,
      hasDropped: false,
      rewardOutcome: null,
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
        rewardOutcome: null,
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
        rewardOutcome: null,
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

    const rewardOutcome = drawRewardOutcome();
    updateNodeProofState(selectedPoint.id, (current) => ({
      ...current,
      uploadStatus: "dropped",
      hasVerified: true,
      hasDropped: true,
      rewardOutcome,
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
  const handleScrollToMapTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const totalDisplay = Number.isInteger(sessionStats.total)
    ? String(sessionStats.total)
    : sessionStats.total.toFixed(1);

  return (
    <>
      <section
        className={`relative min-h-screen text-black transition duration-700 ease-out ${
          mapEntered ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
        }`}
      >
        <MapPageBackground />

      <div className="relative z-10 flex min-h-screen flex-col">
      <div className="flex flex-col lg:flex-row min-h-screen">
        <div
          className="relative overflow-hidden isolate h-[68vh] min-h-[420px] lg:h-screen lg:min-h-0 lg:w-[68vw] lg:flex-none"
        >
          <div className="absolute inset-0 overflow-hidden">
            <div className="relative h-full w-full">
              <img
                src="/images/mapfinal.png"
                alt=""
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(244,248,243,0.08) 0%, rgba(237,244,236,0) 36%, rgba(233,240,232,0.14) 100%)",
                }}
              />

              {MAP_POINTS.map((point) => {
                const isActive = point.id === selectedPointId;
                return (
                  <div key={point.id} className="absolute z-20" style={point.position}>
                    <button
                      type="button"
                      onClick={() => handleSelectPoint(point.id)}
                      aria-label={`选择${point.name}`}
                      className={`absolute w-[10px] h-[10px] rounded-full cursor-pointer transition -translate-x-1/2 -translate-y-1/2 bg-black ${
                        isActive ? "ring-4 ring-black/20 scale-110" : "hover:scale-110"
                      }`}
                    />
                    <div
                      className="absolute left-[12px] top-[-8px] whitespace-nowrap text-[clamp(0.82rem,0.95vw,1rem)] leading-none text-[#2e342f] pointer-events-none"
                      style={panelTextStyle}
                    >
                      {point.name}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div
          className="lg:w-[32vw] lg:flex-none lg:h-screen flex flex-col min-h-0 overflow-hidden px-4 sm:px-6 lg:px-8 xl:px-10 pt-4 lg:pt-4 pb-4 sm:pb-5"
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

          </div>

          <div className="pt-4.5 border-t border-gray-200 mt-3.5 flex-1 min-h-0 flex flex-col">
            <div className="transition-opacity duration-300 opacity-100 h-full min-h-0 flex flex-col">
              <div className="action-state-block flex-1 min-h-0 overflow-y-auto pr-1 space-y-2.5">
                <div className="interactive-flow">
                  {flowState === "drop" ? (
                    <div className="space-y-2.5">
                      <p
                        className="text-[clamp(0.88rem,0.95vw,0.96rem)] leading-[1.3] text-gray-400"
                        style={panelTextStyle}
                      >
                        {DROP_SECTION.title}
                      </p>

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
                      )}

                      <p
                        className="text-[clamp(0.88rem,0.95vw,0.96rem)] leading-[1.3] text-gray-400 pt-1"
                        style={panelTextStyle}
                      >
                        {LOTTERY_SECTION.title}
                      </p>
                      <p
                        className="text-[clamp(0.9rem,1vw,1rem)] leading-[1.38] text-gray-500"
                        style={panelTextStyle}
                      >
                        {LOTTERY_SECTION.body}
                      </p>

                      <button
                        type="button"
                        onClick={handleConfirmActionCompletion}
                        className="w-full px-6 py-3 rounded-full border border-gray-300 text-[clamp(0.98rem,1.1vw,1.06rem)] font-medium leading-[1.2] tracking-[0.01em] text-gray-600 hover:bg-gray-50 transition"
                        style={panelTextStyle}
                      >
                        我已完成这次轻量动作
                      </button>
                    </div>
                  ) : flowState === "upload" ? (
                    <div
                      className="rounded-[18px] border border-[#d5ddd4] bg-[#f7faf7] px-3 py-3"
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
                  ) : (
                    <div className="space-y-2.5">
                      <div
                        className="rounded-[14px] border border-[#d8e0d8] bg-[#f8fbf8] px-3 py-2"
                        style={panelTextStyle}
                      >
                        <p className="text-[clamp(0.9rem,0.98vw,0.98rem)] text-[#5a665d] leading-[1.35]">
                          本次掉落已完成
                        </p>
                        <p className="text-[clamp(0.82rem,0.9vw,0.9rem)] text-[#7c887f] leading-[1.35] mt-1">
                          {selectedNodeProof.uploadStatus === "dropped"
                            ? "已完成一次轻量动作"
                            : "已收到这次轻量证明"}
                        </p>
                      </div>

                      {selectedNodeProof.rewardOutcome && (
                        <div
                          className="rounded-[16px] border border-[#d9e1da] bg-white/75 px-3.5 py-3 shadow-[0_8px_20px_rgba(95,115,101,0.08)]"
                          style={panelTextStyle}
                        >
                          <p className="text-[clamp(0.84rem,0.9vw,0.92rem)] text-[#7a877f] mb-1.5 leading-[1.3]">
                            {selectedNodeProof.rewardOutcome.title}
                          </p>
                          {selectedNodeProof.rewardOutcome.name ? (
                            <>
                              <p className="text-[clamp(1rem,1.1vw,1.08rem)] text-[#49574f] leading-[1.35] mb-1.5">
                                {selectedNodeProof.rewardOutcome.name}
                              </p>
                              <p className="text-[clamp(0.9rem,0.98vw,0.98rem)] text-[#68766f] leading-[1.4]">
                                {selectedNodeProof.rewardOutcome.text}
                              </p>
                              {selectedNodeProof.rewardOutcome.redeemCode && (
                                <div className="mt-2.5 pt-2 border-t border-[#e4ebe4]">
                                  <p className="text-[clamp(0.82rem,0.9vw,0.9rem)] text-[#7c8a82] leading-[1.35] mb-1">
                                    兑换码：<span className="text-[#2f3a33] tracking-[0.04em]">{selectedNodeProof.rewardOutcome.redeemCode}</span>
                                  </p>
                                  <p className="text-[clamp(0.8rem,0.88vw,0.88rem)] text-[#8a9690] leading-[1.35]">
                                    （到现场兑换实体奖品）
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      navigator.clipboard.writeText(selectedNodeProof.rewardOutcome?.redeemCode ?? "")
                                    }
                                    className="mt-2 text-[clamp(0.8rem,0.88vw,0.88rem)] text-[#6f7f75] hover:text-[#5f6f65] transition"
                                  >
                                    复制兑换码
                                  </button>
                                </div>
                              )}
                            </>
                          ) : (
                            <p className="text-[clamp(1rem,1.1vw,1.08rem)] text-[#55635b] leading-[1.4]">
                              {selectedNodeProof.rewardOutcome.text}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <input
                  hidden
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleProofFileChange}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
      </section>

      <section className="relative min-h-screen overflow-x-hidden text-[#2f3a33]">
        <MapPageBackground />

        <div className="relative z-10 min-h-screen flex items-center justify-center px-6 py-10">
          <section className="w-full max-w-[680px] text-center">
            <h2
              className="text-[clamp(1.45rem,2.6vw,2rem)] leading-[1.55] text-[#516156] tracking-[0.02em] mb-9"
              style={{ fontFamily: '"CustomMixed", serif', fontWeight: 430 }}
            >
              这片刻的停留，让世界轻盈了一分
            </h2>

            <div className="grid grid-cols-2 gap-3 max-w-[420px] mx-auto mb-6">
              <article className="rounded-2xl border border-white/45 bg-white/48 shadow-[0_10px_24px_rgba(92,114,98,0.12)] px-4 py-4 backdrop-blur-[1.5px]">
                <p
                  className="text-[clamp(0.82rem,1vw,0.9rem)] text-[#6e7f73] mb-1.5"
                  style={{ fontFamily: '"CustomMixed", serif' }}
                >
                  今日行为
                </p>
                <p
                  className="text-[clamp(1.18rem,1.8vw,1.4rem)] text-[#3f4f44] tracking-[0.02em]"
                  style={{ fontFamily: '"CustomMixed", serif' }}
                >
                  {sessionStats.count} 次
                </p>
              </article>

              <article className="rounded-2xl border border-white/45 bg-white/48 shadow-[0_10px_24px_rgba(92,114,98,0.12)] px-4 py-4 backdrop-blur-[1.5px]">
                <p
                  className="text-[clamp(0.82rem,1vw,0.9rem)] text-[#6e7f73] mb-1.5"
                  style={{ fontFamily: '"CustomMixed", serif' }}
                >
                  累计轻量
                </p>
                <p
                  className="text-[clamp(1.18rem,1.8vw,1.4rem)] text-[#3f4f44] tracking-[0.02em]"
                  style={{ fontFamily: '"CustomMixed", serif' }}
                >
                  {totalDisplay} g
                </p>
              </article>
            </div>

            <p
              className="text-[clamp(0.82rem,1vw,0.92rem)] text-[#839287] mb-8"
              style={{ fontFamily: '"CustomMixed", serif' }}
            >
              你不是唯一一个这样做的人
            </p>

            <button
              type="button"
              onClick={handleScrollToMapTop}
              className="inline-flex items-center justify-center min-w-[220px] rounded-full border border-[#d4ddd5] bg-white/70 px-8 py-3 text-[clamp(1rem,1.2vw,1.08rem)] text-[#344539] shadow-[0_8px_20px_rgba(95,115,101,0.1)] transition hover:bg-white/82"
              style={{ fontFamily: '"CustomMixed", serif' }}
            >
              再去走走
            </button>

            <button
              type="button"
              onClick={clearSessionStats}
              className="mt-4 text-[clamp(0.88rem,1vw,0.95rem)] text-[#809084]"
              style={{ fontFamily: '"CustomMixed", serif' }}
            >
              今天先这样
            </button>
          </section>
        </div>
      </section>
    </>
  );
}
