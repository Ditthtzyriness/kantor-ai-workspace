"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { agents, ZONES, type ActivityZone, type AgentStatus } from "@/lib/agents";

type AgentVisual = {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  activity: string;
  bubble: string;
  status: AgentStatus;
};

type Props = {
  statuses: Record<string, AgentStatus>;
  latestOutputs: Record<string, string>;
  selectedAgent: string;
  onSelectAgent: (id: string) => void;
};

export default function IsometricOffice3D({
  statuses,
  latestOutputs,
  selectedAgent,
  onSelectAgent,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const statusesRef = useRef(statuses);
  const outputsRef = useRef(latestOutputs);
  const onSelectRef = useRef(onSelectAgent);
  const [overlays, setOverlays] = useState<AgentVisual[]>([]);
  const [clockText, setClockText] = useState("09:00");

  useEffect(() => {
    statusesRef.current = statuses;
  }, [statuses]);

  useEffect(() => {
    outputsRef.current = latestOutputs;
  }, [latestOutputs]);

  useEffect(() => {
    onSelectRef.current = onSelectAgent;
  }, [onSelectAgent]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      );
    };
    updateClock();
    const t = setInterval(updateClock, 10000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x93c572);

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 420;
    const aspect = width / height;
    const d = 6.6;

    const camera = new THREE.OrthographicCamera(
      -d * aspect,
      d * aspect,
      d,
      -d,
      0.1,
      100
    );
    camera.position.set(11, 10.5, 11);
    camera.lookAt(0, 0.4, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.78);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xfff7ed, 0.95);
    sun.position.set(10, 16, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    scene.add(sun);

    const officeGroup = new THREE.Group();
    scene.add(officeGroup);

    const box = (
      w: number,
      h: number,
      dep: number,
      color: number,
      x: number,
      y: number,
      z: number,
      castShadow = true
    ) => {
      const geo = new THREE.BoxGeometry(w, h, dep);
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      officeGroup.add(mesh);
      return mesh;
    };

    // Lantai halaman rumput + lantai kayu rumah kantor
    box(13.5, 0.3, 12.5, 0x7cb342, 0, -0.25, 0, false);
    box(10.8, 0.25, 9.6, 0xe7d3b5, 0, -0.05, 0, false);
    box(4.6, 0.04, 4.4, 0xd97757, -1.2, 0.09, 0.2, false);
    box(3.4, 0.04, 3.0, 0x94a3b8, -4.0, 0.09, 3.1, false);

    // Dinding Rumah Kantor Cutaway
    box(10.8, 2.6, 0.25, 0xfef3c7, 0, 1.3, -4.7);
    box(0.25, 2.6, 9.6, 0xfde68a, -5.3, 1.3, 0);
    box(3.4, 0.35, 0.3, 0xb45309, 3.6, 2.55, 4.65);
    box(0.25, 2.5, 0.25, 0x92400e, 5.1, 1.25, 4.65);

    // Sekat Ruangan
    box(4.8, 1.35, 0.14, 0xd6ccc2, -1.2, 0.68, 0.35);
    box(0.14, 1.35, 4.6, 0xd6ccc2, 2.1, 0.68, -2.2);

    // MISSION BOARD
    box(2.3, 1.3, 0.12, 0x1e293b, 4.0, 1.45, -4.5);
    box(2.05, 1.05, 0.14, 0xffffff, 4.0, 1.45, -4.46);
    box(0.5, 0.35, 0.16, 0xfacc15, 3.45, 1.65, -4.43);
    box(0.5, 0.35, 0.16, 0x38bdf8, 4.05, 1.65, -4.43);
    box(0.5, 0.35, 0.16, 0x4ade80, 3.75, 1.2, -4.43);

    // PANTRY KOPI
    box(1.8, 0.85, 0.85, 0xffffff, -4.2, 0.43, -4.0);
    box(1.85, 0.08, 0.9, 0x475569, -4.2, 0.88, -4.0);
    box(0.42, 0.45, 0.38, 0x0f172a, -4.5, 1.12, -4.0);
    box(0.22, 0.28, 0.22, 0xef4444, -3.8, 1.03, -4.0);

    // SOFA LOUNGE
    box(2.1, 0.45, 0.85, 0x3b82f6, -4.1, 0.25, 3.8);
    box(2.1, 0.85, 0.25, 0x2563eb, -4.1, 0.45, 4.15);
    box(1.0, 0.32, 0.6, 0x92400e, -4.1, 0.18, 2.7);

    // MEJA RAPAT
    box(2.1, 0.1, 1.3, 0xf8fafc, 3.7, 0.72, 2.9);
    box(0.16, 0.7, 0.16, 0x334155, 2.9, 0.35, 2.4);
    box(0.16, 0.7, 0.16, 0x334155, 4.5, 0.35, 3.4);

    const createWorkstation = (x: number, z: number, accentColor: number) => {
      box(1.55, 0.09, 0.85, 0xd97706, x, 0.72, z);
      box(0.1, 0.7, 0.1, 0x334155, x - 0.68, 0.35, z - 0.34);
      box(0.1, 0.7, 0.1, 0x334155, x + 0.68, 0.35, z - 0.34);
      box(0.1, 0.7, 0.1, 0x334155, x - 0.68, 0.35, z + 0.34);
      box(0.1, 0.7, 0.1, 0x334155, x + 0.68, 0.35, z + 0.34);
      box(0.65, 0.42, 0.06, 0x0f172a, x, 1.05, z - 0.2);
      box(0.57, 0.34, 0.07, accentColor, x, 1.05, z - 0.19);
      box(0.12, 0.18, 0.08, 0x475569, x, 0.82, z - 0.2);
      box(0.48, 0.08, 0.48, 0x1e293b, x, 0.45, z + 0.55);
      box(0.46, 0.48, 0.08, 0x1e293b, x, 0.72, z + 0.76);
    };

    const createPlant = (x: number, z: number) => {
      box(0.42, 0.38, 0.42, 0xb45309, x, 0.2, z);
      const leaves = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.36, 0),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 })
      );
      leaves.position.set(x, 0.62, z);
      leaves.castShadow = true;
      officeGroup.add(leaves);
    };

    createPlant(-4.8, -1.6);
    createPlant(4.7, -1.2);
    createPlant(4.7, 4.1);
    createPlant(-1.0, -4.1);

    type CharState = {
      id: string;
      group: THREE.Group;
      leftArm: THREE.Mesh;
      rightArm: THREE.Mesh;
      targetX: number;
      targetZ: number;
      zone: ActivityZone;
      activityText: string;
      banterText: string;
      nextSwitch: number;
      nextBanter: number;
    };

    const chars: CharState[] = [];
    const clickableMeshes: THREE.Object3D[] = [];

    agents.forEach((ag, idx) => {
      createWorkstation(ag.deskPos[0], ag.deskPos[1], ag.shirtColor);

      const g = new THREE.Group();
      g.position.set(ag.deskPos[0], 0.08, ag.deskPos[1] + 0.55);

      const legs = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.42, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x1e293b })
      );
      legs.position.y = 0.21;
      legs.castShadow = true;
      g.add(legs);

      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.48, 0.28),
        new THREE.MeshStandardMaterial({ color: ag.shirtColor })
      );
      torso.position.y = 0.65;
      torso.castShadow = true;
      torso.userData = { agentId: ag.id };
      g.add(torso);
      clickableMeshes.push(torso);

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.36, 0.36),
        new THREE.MeshStandardMaterial({ color: ag.skinColor })
      );
      head.position.y = 1.1;
      head.castShadow = true;
      head.userData = { agentId: ag.id };
      g.add(head);
      clickableMeshes.push(head);

      const hair = new THREE.Mesh(
        new THREE.BoxGeometry(0.39, 0.14, 0.39),
        new THREE.MeshStandardMaterial({ color: 0x1e1b18 })
      );
      hair.position.y = 1.28;
      g.add(hair);

      const armGeo = new THREE.BoxGeometry(0.12, 0.38, 0.12);
      const armMat = new THREE.MeshStandardMaterial({ color: ag.skinColor });
      const leftArm = new THREE.Mesh(armGeo, armMat);
      leftArm.position.set(-0.28, 0.64, 0);
      g.add(leftArm);

      const rightArm = new THREE.Mesh(armGeo, armMat);
      rightArm.position.set(0.28, 0.64, 0);
      g.add(rightArm);

      officeGroup.add(g);

      chars.push({
        id: ag.id,
        group: g,
        leftArm,
        rightArm,
        targetX: ag.deskPos[0],
        targetZ: ag.deskPos[1] + 0.55,
        zone: "desk",
        activityText: "Siap di meja kerja",
        banterText: ag.banterIdle[idx % ag.banterIdle.length],
        nextSwitch: performance.now() + 2500 + idx * 1400,
        nextBanter: performance.now() + 3500 + idx * 1700,
      });
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData.agentId) {
        onSelectRef.current(hits[0].object.userData.agentId);
      }
    };
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 420;
      const asp = w / h;
      camera.left = -d * asp;
      camera.right = d * asp;
      camera.top = d;
      camera.bottom = -d;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    let frameId = 0;
    let lastOverlaySync = 0;
    const tempVec = new THREE.Vector3();

    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate);

      chars.forEach((ch, idx) => {
        const ag = agents[idx];
        const st = statusesRef.current[ag.id] || "idle";

        if (st === "working" || st === "thinking") {
          ch.zone = "desk";
          ch.targetX = ag.deskPos[0];
          ch.targetZ = ag.deskPos[1] + 0.55;
          ch.activityText = st === "thinking" ? "Menganalisis brief..." : "Mengerjakan tugas...";
          if (now > ch.nextBanter) {
            const choices = ag.banterWorking.filter((t) => t !== ch.banterText);
            ch.banterText = choices[Math.floor(Math.random() * choices.length)] || ag.banterWorking[0];
            ch.nextBanter = now + 3200 + idx * 450;
          }
        } else {
          if (now > ch.nextSwitch) {
            const pool: ActivityZone[] = ["desk", "board", "pantry", "lounge", "meeting"];
            const pick = pool[Math.floor(Math.random() * pool.length)];
            ch.zone = pick;
            if (pick === "desk") {
              ch.targetX = ag.deskPos[0];
              ch.targetZ = ag.deskPos[1] + 0.55;
              ch.activityText = st === "done" ? "Tugas selesai!" : "Standby di meja";
            } else {
              const offset = (idx - 1.5) * 0.45;
              ch.targetX = ZONES[pick].pos[0] + offset;
              ch.targetZ = ZONES[pick].pos[1] + (idx % 2 === 0 ? 0.2 : -0.2);
              ch.activityText = ZONES[pick].label;
            }
            ch.nextSwitch = now + 5500 + Math.random() * 4000;
          }

          if (now > ch.nextBanter) {
            const list = st === "done" ? ag.banterDone : ag.banterIdle;
            const choices = list.filter((t) => t !== ch.banterText);
            ch.banterText = choices[Math.floor(Math.random() * choices.length)] || list[0];
            ch.nextBanter = now + 4000 + idx * 700 + Math.random() * 1800;
          }
        }

        const dx = ch.targetX - ch.group.position.x;
        const dz = ch.targetZ - ch.group.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.06) {
          const speed = st === "working" ? 0.055 : 0.032;
          ch.group.position.x += (dx / dist) * speed;
          ch.group.position.z += (dz / dist) * speed;
          ch.group.rotation.y = Math.atan2(dx, dz);
          ch.group.position.y = 0.08 + Math.abs(Math.sin(now * 0.012)) * 0.08;
          ch.leftArm.rotation.x = Math.sin(now * 0.012) * 0.6;
          ch.rightArm.rotation.x = -Math.sin(now * 0.012) * 0.6;
        } else {
          ch.group.position.y = 0.08;
          if (ch.zone === "desk") {
            ch.group.rotation.y = Math.PI;
            if (st === "working" || st === "thinking") {
              ch.leftArm.rotation.x = -0.9 + Math.sin(now * 0.03) * 0.25;
              ch.rightArm.rotation.x = -0.9 - Math.sin(now * 0.03) * 0.25;
            } else {
              ch.leftArm.rotation.x = -0.3;
              ch.rightArm.rotation.x = -0.3;
            }
          } else {
            ch.leftArm.rotation.x = 0;
            ch.rightArm.rotation.x = 0;
          }
        }
      });

      officeGroup.rotation.y = Math.sin(now * 0.0003) * 0.04;
      renderer.render(scene, camera);

      if (now - lastOverlaySync > 60) {
        lastOverlaySync = now;
        const w = container.clientWidth || 360;
        const h = container.clientHeight || 420;
        const nextOverlays: AgentVisual[] = chars.map((ch, idx) => {
          const ag = agents[idx];
          const st = statusesRef.current[ag.id] || "idle";
          tempVec.set(
            ch.group.position.x,
            ch.group.position.y + 1.65,
            ch.group.position.z
          );
          tempVec.applyMatrix4(officeGroup.matrixWorld);
          tempVec.project(camera);
          const screenX = (tempVec.x * 0.5 + 0.5) * w;
          const screenY = (-tempVec.y * 0.5 + 0.5) * h;

          const rawOut = outputsRef.current[ag.id];
          const cleanSnippet = rawOut
            ? rawOut.replace(/[#*`>-]/g, "").trim().slice(0, 72) + "..."
            : "";

          const displayBubble =
            st === "done" && cleanSnippet && Math.floor(now / 5000) % 2 === 0
              ? cleanSnippet
              : ch.banterText;

          return {
            id: ag.id,
            name: ag.name.split(" ")[0],
            color: ag.color,
            x: Math.max(68, Math.min(w - 68, screenX)),
            y: Math.max(46, Math.min(h - 36, screenY)),
            activity: ch.activityText,
            bubble: displayBubble,
            status: st,
          };
        });
        setOverlays(nextOverlays);
      }
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative h-[430px] w-full overflow-hidden rounded-2xl border-2 border-slate-900 bg-[#8ecae6] shadow-[4px_4px_0px_#0f172a] sm:h-[500px]">
      <div ref={mountRef} className="h-full w-full cursor-pointer" />

      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-xl border-2 border-slate-900 bg-slate-950/90 px-3 py-1.5 text-white shadow-[2px_2px_0px_#0f172a]">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
        <div>
          <p className="text-xs font-black tracking-tight">Kantor AI 3D</p>
          <p className="text-[10px] text-slate-300">4 Agen Aktif · Klik karakter</p>
        </div>
      </div>

      <div className="pointer-events-none absolute right-3 top-3 rounded-xl border-2 border-slate-900 bg-white/95 px-3 py-1 text-right shadow-[2px_2px_0px_#0f172a]">
        <p className="text-sm font-black text-slate-950">{clockText}</p>
        <p className="text-[9px] font-bold uppercase text-slate-500">Live Office</p>
      </div>

      {overlays.map((item) => {
        const isSelected = selectedAgent === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectAgent(item.id)}
            style={{
              left: `${item.x}px`,
              top: `${item.y}px`,
              transform: "translate(-50%, -100%)",
            }}
            className="absolute z-10 flex flex-col items-center text-left transition-transform hover:scale-105"
          >
            <div className="mb-1 max-w-[165px] rounded-xl border-2 border-slate-900 bg-white px-2.5 py-1.5 text-[10px] font-bold leading-snug text-slate-900 shadow-[2px_2px_0px_#0f172a]">
              “{item.bubble}”
            </div>

            <div
              className={`flex items-center gap-1.5 rounded-full border-2 border-slate-900 px-2.5 py-0.5 text-[10px] font-extrabold shadow-[2px_2px_0px_#0f172a] ${
                isSelected
                  ? "bg-[#facc15] text-slate-950"
                  : "bg-slate-900 text-white"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.name}</span>
              <span className="opacity-75">· {item.activity}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
