"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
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

// Generator Tekstur Prosedural HD 512x512 agar permukaan kayu, ubin, layar monitor & papan misi tajam (tidak burik)
function makeWoodTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#d9b382";
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? "#cfa46e" : "#dfc096";
    ctx.fillRect(0, y, 512, 30);
    ctx.fillStyle = "#b0834d";
    ctx.fillRect(0, y + 30, 512, 2);
    // Serat kayu halus
    ctx.strokeStyle = "rgba(120, 72, 24, 0.14)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, y + 5 + i * 4);
      ctx.bezierCurveTo(170, y + 2 + i * 4, 340, y + 8 + i * 4, 512, y + 5 + i * 4);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = 8;
  return tex;
}

function makeScreenTexture(hexColor: string, label: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 512, 320);
  // Header bar IDE / Dashboard
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 512, 38);
  ctx.fillStyle = "#f43f5e";
  ctx.beginPath(); ctx.arc(22, 19, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#facc15";
  ctx.beginPath(); ctx.arc(42, 19, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#4ade80";
  ctx.beginPath(); ctx.arc(62, 19, 6, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = hexColor;
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(label, 90, 26);

  // Baris kode / grafik tajam
  const colors = ["#38bdf8", "#facc15", "#4ade80", "#f472b6", "#a78bfa"];
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = colors[i % colors.length];
    const w = 110 + ((i * 73) % 260);
    ctx.fillRect(28 + (i % 3) * 18, 58 + i * 26, w, 12);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

function makeMissionBoardTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1024, 512);
  // Header Papan Misi
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 1024, 86);
  ctx.fillStyle = "#facc15";
  ctx.font = "900 42px sans-serif";
  ctx.fillText("📌 MISSION BOARD — KANTOR AI", 36, 58);

  // 3 Kolom Kanban HD
  const cols = [
    { title: "TODO", x: 32, bg: "#fef9c3", card: "#fde047" },
    { title: "IN PROGRESS", x: 362, bg: "#e0f2fe", card: "#7dd3fc" },
    { title: "DONE ✅", x: 692, bg: "#dcfce7", card: "#86efac" },
  ];
  cols.forEach((col) => {
    ctx.fillStyle = col.bg;
    ctx.fillRect(col.x, 110, 300, 370);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 4;
    ctx.strokeRect(col.x, 110, 300, 370);
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 24px sans-serif";
    ctx.fillText(col.title, col.x + 18, 148);

    ctx.fillStyle = col.card;
    ctx.fillRect(col.x + 16, 170, 268, 82);
    ctx.strokeRect(col.x + 16, 170, 268, 82);
    ctx.fillRect(col.x + 16, 272, 268, 82);
    ctx.strokeRect(col.x + 16, 272, 268, 82);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

function makeSignTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = "#facc15";
  ctx.font = "900 46px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("KANTOR AI STUDIO", 256, 80);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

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
  const zoomRef = useRef(6.2);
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
    scene.background = new THREE.Color(0x8ecae6);

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 440;
    const aspect = width / height;

    const camera = new THREE.OrthographicCamera(
      -zoomRef.current * aspect,
      zoomRef.current * aspect,
      zoomRef.current,
      -zoomRef.current,
      0.1,
      100
    );
    camera.position.set(11.5, 10.8, 11.5);
    camera.lookAt(0, 0.45, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 2, 3)); // Ultra HD Retina DPR
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Pencahayaan Studio HD 3-Titik
    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x334155, 0.72);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff7ed, 1.15);
    sun.position.set(11, 18, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048; // HD Shadow 2K
    sun.shadow.mapSize.height = 2048;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const fillLight = new THREE.PointLight(0xfef08a, 0.55, 18);
    fillLight.position.set(-3, 4.5, 2);
    scene.add(fillLight);

    const officeGroup = new THREE.Group();
    scene.add(officeGroup);

    const woodTex = makeWoodTexture();
    const boardTex = makeMissionBoardTexture();
    const signTex = makeSignTexture();

    const makeBox = (
      w: number,
      h: number,
      dep: number,
      matOrColor: number | THREE.Material,
      x: number,
      y: number,
      z: number,
      castShadow = true
    ) => {
      const geo = new THREE.BoxGeometry(w, h, dep);
      const mat =
        typeof matOrColor === "number"
          ? new THREE.MeshStandardMaterial({
              color: matOrColor,
              roughness: 0.55,
              metalness: 0.06,
            })
          : matOrColor;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      officeGroup.add(mesh);
      return mesh;
    };

    // Halaman rumput & pondasi rumah kantor
    makeBox(14.2, 0.35, 13.2, 0x65a30d, 0, -0.28, 0, false);
    makeBox(11.2, 0.16, 10.0, 0x475569, 0, -0.1, 0, false);
    // Lantai parket kayu HD
    makeBox(
      10.8,
      0.16,
      9.6,
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.45 }),
      0,
      0.02,
      0,
      false
    );

    // Karpet ruang kerja & sofa
    makeBox(4.7, 0.03, 4.5, 0xe07a5f, -1.1, 0.11, 0.25, false);
    makeBox(3.5, 0.03, 3.1, 0x64748b, -4.0, 0.11, 3.1, false);

    // Dinding Rumah Kantor HD dengan lis plafon & jendela kaca terang
    makeBox(10.8, 2.75, 0.28, 0xfef3c7, 0, 1.45, -4.7);
    makeBox(10.9, 0.16, 0.36, 0x92400e, 0, 2.85, -4.7); // Lis atap belakang
    makeBox(0.28, 2.75, 9.6, 0xfde68a, -5.3, 1.45, 0);
    makeBox(0.36, 0.16, 9.7, 0x92400e, -5.3, 2.85, 0); // Lis atap kiri

    // Jendela besar di dinding kiri dengan bingkai kayu & cahaya langit
    makeBox(0.32, 1.35, 2.6, 0x78350f, -5.28, 1.65, -1.6);
    makeBox(
      0.34,
      1.15,
      2.35,
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.35,
        roughness: 0.15,
      }),
      -5.28,
      1.65,
      -1.6,
      false
    );

    // Gerbang Teras Depan + Papan Nama "KANTOR AI STUDIO" HD
    makeBox(3.6, 0.55, 0.32, new THREE.MeshStandardMaterial({ map: signTex }), 3.5, 2.6, 4.65);
    makeBox(0.24, 2.6, 0.24, 0x78350f, 5.15, 1.35, 4.65);
    makeBox(0.24, 2.6, 0.24, 0x78350f, 1.85, 1.35, 4.65);

    // Sekat kaca semi-transparan antar area kerja
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
    });
    makeBox(4.8, 1.25, 0.08, glassMat, -1.1, 0.72, 0.35);
    makeBox(4.8, 0.12, 0.14, 0x78350f, -1.1, 1.36, 0.35);
    makeBox(0.08, 1.25, 4.5, glassMat, 2.1, 0.72, -2.2);
    makeBox(0.14, 0.12, 4.5, 0x78350f, 2.1, 1.36, -2.2);

    // MISSION BOARD HD di dinding belakang
    makeBox(2.6, 1.45, 0.14, 0x0f172a, 3.85, 1.55, -4.5);
    makeBox(
      2.42,
      1.28,
      0.16,
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.35 }),
      3.85,
      1.55,
      -4.47
    );

    // PANTRY KOPI & KULKAS MINI
    makeBox(1.9, 0.9, 0.88, 0xffffff, -4.2, 0.5, -4.0);
    makeBox(1.96, 0.08, 0.94, 0x334155, -4.2, 0.96, -4.0);
    makeBox(0.45, 0.52, 0.42, 0x0f172a, -4.55, 1.24, -4.0); // Espresso machine
    makeBox(0.18, 0.18, 0.18, 0xfacc15, -4.55, 1.08, -3.76); // Cangkir kuning
    makeBox(0.28, 0.36, 0.28, 0xf43f5e, -3.85, 1.15, -4.0); // Jar camilan

    // SOFA LOUNGE EMPUK (Rounded cushions)
    makeBox(2.2, 0.42, 0.9, 0x2563eb, -4.1, 0.28, 3.8);
    makeBox(2.2, 0.88, 0.26, 0x1d4ed8, -4.1, 0.5, 4.18);
    makeBox(0.45, 0.42, 0.45, 0xfacc15, -4.65, 0.56, 3.85); // Bantal sofa kuning
    makeBox(0.45, 0.42, 0.45, 0x38bdf8, -3.55, 0.56, 3.85); // Bantal sofa biru
    makeBox(1.1, 0.34, 0.65, 0x78350f, -4.1, 0.22, 2.65); // Meja tamu kayu

    // MEJA RAPAT OVAL / MODERN
    makeBox(2.2, 0.1, 1.35, 0xf8fafc, 3.7, 0.76, 2.9);
    makeBox(0.24, 0.72, 0.24, 0x1e293b, 3.7, 0.38, 2.9);

    // Helper Workstation + Monitor PC Layar HD Menyala
    const createWorkstation = (x: number, z: number, hexAccent: string, label: string) => {
      makeBox(1.62, 0.09, 0.88, 0xd97706, x, 0.76, z);
      makeBox(0.09, 0.72, 0.09, 0x1e293b, x - 0.72, 0.38, z - 0.36);
      makeBox(0.09, 0.72, 0.09, 0x1e293b, x + 0.72, 0.38, z - 0.36);
      makeBox(0.09, 0.72, 0.09, 0x1e293b, x - 0.72, 0.38, z + 0.36);
      makeBox(0.09, 0.72, 0.09, 0x1e293b, x + 0.72, 0.38, z + 0.36);

      // Monitor Widescreen HD
      const scrTex = makeScreenTexture(hexAccent, label);
      makeBox(0.76, 0.48, 0.05, 0x0f172a, x, 1.12, z - 0.22);
      makeBox(
        0.7,
        0.42,
        0.06,
        new THREE.MeshStandardMaterial({
          map: scrTex,
          emissiveMap: scrTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.45,
          roughness: 0.2,
        }),
        x,
        1.12,
        z - 0.21
      );
      makeBox(0.12, 0.2, 0.08, 0x334155, x, 0.86, z - 0.22);
      // Keyboard & Mouse
      makeBox(0.42, 0.03, 0.16, 0xe2e8f0, x - 0.06, 0.82, z + 0.12);
      makeBox(0.08, 0.03, 0.12, 0x38bdf8, x + 0.28, 0.82, z + 0.12);

      // Kursi Ergonomis
      makeBox(0.5, 0.08, 0.5, 0x0f172a, x, 0.48, z + 0.58);
      makeBox(0.46, 0.52, 0.08, 0x1e293b, x, 0.76, z + 0.8);
      makeBox(0.1, 0.4, 0.1, 0x475569, x, 0.26, z + 0.58);
    };

    const createPlant = (x: number, z: number) => {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.18, 0.38, 20),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 })
      );
      pot.position.set(x, 0.25, z);
      pot.castShadow = true;
      officeGroup.add(pot);

      const leaves = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 20, 16),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 })
      );
      leaves.position.set(x, 0.64, z);
      leaves.castShadow = true;
      officeGroup.add(leaves);
    };

    createPlant(-4.8, -1.6);
    createPlant(4.7, -1.2);
    createPlant(4.7, 4.1);
    createPlant(-1.0, -4.1);

    // Karakter 3D Smooth High-Poly dengan Wajah, Rambut, Mata & Aksesori Unik
    type CharState = {
      id: string;
      group: THREE.Group;
      headGroup: THREE.Group;
      leftArm: THREE.Group;
      rightArm: THREE.Group;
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
      createWorkstation(
        ag.deskPos[0],
        ag.deskPos[1],
        ag.color,
        ag.department.toUpperCase()
      );

      const g = new THREE.Group();
      g.position.set(ag.deskPos[0], 0.1, ag.deskPos[1] + 0.58);

      // Sepatu & Kaki Smooth Capsule/Cylinder
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      const pantMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
      [-0.1, 0.1].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.42, 16), pantMat);
        leg.position.set(lx, 0.24, 0);
        leg.castShadow = true;
        g.add(leg);

        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.24), shoeMat);
        shoe.position.set(lx, 0.05, 0.03);
        shoe.castShadow = true;
        g.add(shoe);
      });

      // Badan / Torso Smooth Capsule
      const shirtMat = new THREE.MeshStandardMaterial({
        color: ag.shirtColor,
        roughness: 0.45,
      });
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.3, 12, 20), shirtMat);
      torso.position.y = 0.68;
      torso.castShadow = true;
      torso.userData = { agentId: ag.id };
      g.add(torso);
      clickableMeshes.push(torso);

      // Grup Kepala Smooth Sphere + Wajah + Rambut + Aksesori
      const headGroup = new THREE.Group();
      headGroup.position.y = 1.15;

      const skinMat = new THREE.MeshStandardMaterial({
        color: ag.skinColor,
        roughness: 0.45,
      });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 24, 24), skinMat);
      head.castShadow = true;
      head.userData = { agentId: ag.id };
      headGroup.add(head);
      clickableMeshes.push(head);

      // Mata Kiri & Kanan (menghadap +Z)
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
      [-0.075, 0.075].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), eyeMat);
        eye.position.set(ex, 0.02, 0.21);
        headGroup.add(eye);
      });

      // Rambut 3D Halus
      const hairColor = ag.id === "sekar" ? 0x3f2305 : ag.id === "nadia" ? 0x4c1d95 : 0x18181b;
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.242, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
        new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.65 })
      );
      hair.position.y = 0.02;
      headGroup.add(hair);

      // Aksesori Spesifik per Karakter
      if (ag.id === "dimas") {
        // Kacamata Engineer
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
        const glassL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.02), frameMat);
        glassL.position.set(-0.075, 0.02, 0.23);
        const glassR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.02), frameMat);
        glassR.position.set(0.075, 0.02, 0.23);
        headGroup.add(glassL, glassR);
      } else if (ag.id === "nadia") {
        // Headphone Designer Pink/Kuning
        const hpMat = new THREE.MeshStandardMaterial({ color: 0xfacc15 });
        const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), hpMat);
        earL.rotation.z = Math.PI / 2;
        earL.position.set(-0.24, 0, 0);
        const earR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), hpMat);
        earR.rotation.z = Math.PI / 2;
        earR.position.set(0.24, 0, 0);
        headGroup.add(earL, earR);
      }

      g.add(headGroup);

      // Lengan Kiri & Kanan Bersendi
      const makeArm = (side: number) => {
        const armPivot = new THREE.Group();
        armPivot.position.set(side * 0.27, 0.84, 0);
        const armMesh = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.065, 0.26, 10, 14),
          skinMat
        );
        armMesh.position.y = -0.14;
        armMesh.castShadow = true;
        armPivot.add(armMesh);
        g.add(armPivot);
        return armPivot;
      };

      const leftArm = makeArm(-1);
      const rightArm = makeArm(1);

      officeGroup.add(g);

      chars.push({
        id: ag.id,
        group: g,
        headGroup,
        leftArm,
        rightArm,
        targetX: ag.deskPos[0],
        targetZ: ag.deskPos[1] + 0.58,
        zone: "desk",
        activityText: "Siap di meja kerja",
        banterText: ag.banterIdle[idx % ag.banterIdle.length],
        nextSwitch: performance.now() + 2600 + idx * 1400,
        nextBanter: performance.now() + 3400 + idx * 1700,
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

    const updateCameraFrustum = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 440;
      const asp = w / h;
      const d = zoomRef.current;
      camera.left = -d * asp;
      camera.right = d * asp;
      camera.top = d;
      camera.bottom = -d;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", updateCameraFrustum);

    let frameId = 0;
    let lastOverlaySync = 0;
    const tempVec = new THREE.Vector3();

    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate);

      // Update zoom kamera jika tombol zoom ditekan
      const currentD = zoomRef.current;
      if (Math.abs(camera.top - currentD) > 0.05) {
        const w = container.clientWidth || 360;
        const h = container.clientHeight || 440;
        const asp = w / h;
        camera.left = -currentD * asp;
        camera.right = currentD * asp;
        camera.top = currentD;
        camera.bottom = -currentD;
        camera.updateProjectionMatrix();
      }

      chars.forEach((ch, idx) => {
        const ag = agents[idx];
        const st = statusesRef.current[ag.id] || "idle";

        if (st === "working" || st === "thinking") {
          ch.zone = "desk";
          ch.targetX = ag.deskPos[0];
          ch.targetZ = ag.deskPos[1] + 0.58;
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
              ch.targetZ = ag.deskPos[1] + 0.58;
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
          ch.group.position.y = 0.1 + Math.abs(Math.sin(now * 0.012)) * 0.07;
          ch.leftArm.rotation.x = Math.sin(now * 0.012) * 0.65;
          ch.rightArm.rotation.x = -Math.sin(now * 0.012) * 0.65;
          ch.headGroup.rotation.z = Math.sin(now * 0.012) * 0.05;
        } else {
          ch.group.position.y = 0.1;
          ch.headGroup.rotation.z = 0;
          if (ch.zone === "desk") {
            ch.group.rotation.y = Math.PI;
            if (st === "working" || st === "thinking") {
              ch.leftArm.rotation.x = -0.95 + Math.sin(now * 0.035) * 0.22;
              ch.rightArm.rotation.x = -0.95 - Math.sin(now * 0.035) * 0.22;
              ch.headGroup.rotation.y = Math.sin(now * 0.008) * 0.14;
            } else {
              ch.leftArm.rotation.x = -0.35;
              ch.rightArm.rotation.x = -0.35;
              ch.headGroup.rotation.y = Math.sin(now * 0.002 + idx) * 0.18;
            }
          } else {
            ch.leftArm.rotation.x = 0;
            ch.rightArm.rotation.x = 0;
            ch.headGroup.rotation.y = Math.sin(now * 0.003 + idx) * 0.25;
          }
        }
      });

      officeGroup.rotation.y = Math.sin(now * 0.00025) * 0.035;
      renderer.render(scene, camera);

      if (now - lastOverlaySync > 60) {
        lastOverlaySync = now;
        const w = container.clientWidth || 360;
        const h = container.clientHeight || 440;
        const nextOverlays: AgentVisual[] = chars.map((ch, idx) => {
          const ag = agents[idx];
          const st = statusesRef.current[ag.id] || "idle";
          tempVec.set(
            ch.group.position.x,
            ch.group.position.y + 1.62,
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
            y: Math.max(48, Math.min(h - 36, screenY)),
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
      window.removeEventListener("resize", updateCameraFrustum);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative h-[450px] w-full overflow-hidden rounded-2xl border-2 border-slate-950 bg-[#8ecae6] shadow-[4px_4px_0px_#0f172a] sm:h-[530px]">
      <div ref={mountRef} className="h-full w-full cursor-pointer" />

      {/* HUD Kiri Atas */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-xl border-2 border-slate-950 bg-slate-950/90 px-3 py-1.5 text-white shadow-[2px_2px_0px_#0f172a]">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
        <div>
          <p className="text-xs font-black tracking-tight">Kantor AI 3D HD</p>
          <p className="text-[10px] text-slate-300">Klik karakter untuk interaksi</p>
        </div>
      </div>

      {/* Jam Digital + Kontrol Zoom Kamera HD */}
      <div className="absolute right-3 top-3 flex items-center gap-1.5">
        <div className="flex items-center gap-1 rounded-xl border-2 border-slate-950 bg-white/95 p-1 shadow-[2px_2px_0px_#0f172a]">
          <button
            type="button"
            title="Zoom In"
            onClick={() => {
              zoomRef.current = Math.max(3.8, zoomRef.current - 0.8);
            }}
            className="rounded-lg p-1.5 hover:bg-slate-100"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Zoom Out"
            onClick={() => {
              zoomRef.current = Math.min(8.5, zoomRef.current + 0.8);
            }}
            className="rounded-lg p-1.5 hover:bg-slate-100"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Reset Kamera"
            onClick={() => {
              zoomRef.current = 6.2;
            }}
            className="rounded-lg p-1.5 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="pointer-events-none rounded-xl border-2 border-slate-950 bg-white/95 px-2.5 py-1 text-right shadow-[2px_2px_0px_#0f172a]">
          <p className="text-xs font-black text-slate-950">{clockText}</p>
          <p className="text-[8px] font-extrabold uppercase text-emerald-600">HD LIVE</p>
        </div>
      </div>

      {/* Speech Bubble Karakter */}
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
            <div className="mb-1 max-w-[168px] rounded-xl border-2 border-slate-950 bg-white px-2.5 py-1.5 text-[10px] font-bold leading-snug text-slate-900 shadow-[2px_2px_0px_#0f172a]">
              “{item.bubble}”
            </div>

            <div
              className={`flex items-center gap-1.5 rounded-full border-2 border-slate-950 px-2.5 py-0.5 text-[10px] font-extrabold shadow-[2px_2px_0px_#0f172a] ${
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
