import React, { useState, useRef, useEffect } from "react";
import * as XLSX from "xlsx";
import { Modal, Button } from "antd";
import "antd/dist/reset.css";
import "./App.css";
import tainghe from "./Media/tainghe.png";
import tainghe1 from "./Media/tainghe1.png";
import dongho from "./Media/dongho.png";
import dongho1 from "./Media/dongho1.png";
import loa from "./Media/loa.png";
import maytinhbang from "./Media/maytinhbang.jpg";
import background from "./Media/background3.jpg";
import confetti from "canvas-confetti";

function App() {
  const [participants, setParticipants] = useState([]);
  const [displayName, setDisplayName] = useState("");
  const [winners, setWinners] = useState({ nhat: [], nhi: [], ba: [], tu: [] });
  const [currentPrize, setCurrentPrize] = useState("tu");
  const [spinning, setSpinning] = useState(false);
  const [showWinners, setShowWinners] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [tempWinner, setTempWinner] = useState(null);
  const [allRejectedPersons, setAllRejectedPersons] = useState([]);

  // STATE MỚI: Kiểm soát việc hiển thị màn hình giới thiệu
  const [isGameStarted, setIsGameStarted] = useState(false);

  const timeouts = useRef([]);

  // Cấu hình giải thưởng
  const prizeConfig = {
    tu: { count: 2, label: "Giải ba", name: "Giải ba: Tai nghe Sony WF-C710N", price: 1980000 },
    ba: { count: 2, label: "Giải nhì", name: "Giải nhì: Đồng hồ Xiaomi Watch 2", price: 2890000 },
    nhi: { count: 1, label: "Giải nhất", name: "Giải nhất: Loa Bluetooth ONYX STUDIO 8", price: 4790000 },
    nhat: { count: 1, label: "Giải đặc biệt", name: "Giải đặc biệt: iPad A16 11 inch Wifi (128GB)", price: 9290000 }
  };


  const prizeOrder = ["tu", "ba", "nhi", "nhat"];
  const prizeLabel = { tu: "giải ba", ba: "giải nhì", nhi: "giải nhất", nhat: "đặc biệt" };

  // Helper: Lấy ảnh giải thưởng (Dùng chung cho cả Intro và Quay số)
  const getPrizeImage = (key) => {
    switch (key) {
      case "nhat": return maytinhbang;
      case "nhi": return loa;
      case "ba": return dongho;
      case "tu": return tainghe;
      default: return tainghe;
    }
  };

  useEffect(() => {
    if (modalVisible) {
      fireConfetti();
    }
  }, [modalVisible]);

  // Cleanup timeouts khi component unmount
  useEffect(() => {
    return () => {
      timeouts.current.forEach(clearTimeout);
    };
  }, []);

  const fireConfetti = () => {
    let canvas = document.createElement("canvas");
    canvas.style.position = "fixed";
    canvas.style.top = "0";
    canvas.style.left = "0";
    canvas.style.width = "100vw";
    canvas.style.height = "100vh";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "9999";
    canvas.id = "confetti-canvas";
    document.body.appendChild(canvas);

    const myConfetti = confetti.create(canvas, {
      resize: true,
      useWorker: true,
    });

    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;

    const interval = setInterval(() => {
      if (Date.now() > animationEnd) {
        clearInterval(interval);
        canvas.remove();
        return;
      }

      myConfetti({
        particleCount: 80,
        spread: 70,
        origin: { x: Math.random(), y: Math.random() - 0.2 },
      });
    }, 250);
  };

  const loadExcel = (e) => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);
      console.log(data, "data");
      setParticipants(data);
      // Reset game start để hiện màn hình giới thiệu
      setIsGameStarted(false);
    };
    reader.readAsBinaryString(file);
  };

  const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const isSamePerson = (p1, p2) => {
    if (!p1 || !p2) return false;
    if (p1 === p2) return true;
    return p1.name === p2.name && p1.congty === p2.congty;
  };

  const hasWonAnyPrize = (person) => {
    if (!person) return false;
    return Object.values(winners).some(prizeWinners =>
      prizeWinners.some(winner => isSamePerson(winner, person))
    );
  };

  const isRejected = (person) => {
    if (!person) return false;
    return allRejectedPersons.some(rejected => isSamePerson(rejected, person));
  };

  const spin = () => {
    const currentWinnersCount = winners[currentPrize].length;
    const requiredCount = prizeConfig[currentPrize].count;

    if (spinning || !participants.length || currentWinnersCount >= requiredCount) return;

    setSpinning(true);

    const availableParticipants = participants.filter(p =>
      !hasWonAnyPrize(p) && !isRejected(p)
    );

    if (availableParticipants.length === 0) {
      setSpinning(false);
      alert("Không còn người nào có thể quay!");
      return;
    }

    let shuffled = shuffleArray([...availableParticipants]);

    const prizeVipMap = { tu: "vip4", ba: "vip3", nhi: "vip2", nhat: "vip1" };
    const vipTarget = availableParticipants.find(
      (p) => (p.vip || "").toLowerCase() === prizeVipMap[currentPrize]
    );

    let finalWinner = null;

    if (vipTarget && !hasWonAnyPrize(vipTarget) && !isRejected(vipTarget)) {
      finalWinner = vipTarget;
    } else {
      finalWinner = shuffled[shuffled.length - 1];
    }

    let animationList = [];
    const totalSteps = 50;

    for (let k = 0; k < totalSteps - 1; k++) {
      const randomPerson = shuffled[Math.floor(Math.random() * shuffled.length)];
      animationList.push(randomPerson);
    }
    animationList.push(finalWinner);


    let currentDelay = 0;
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];

    animationList.forEach((person, i) => {
      let stepDuration = 40;

      if (i > totalSteps - 15) {
        stepDuration = 40 + (i - (totalSteps - 15)) * 40;
      }

      currentDelay += stepDuration;

      const t = setTimeout(() => {
        setDisplayName(person?.name || "---");

        if (i === animationList.length - 1) {
          setTempWinner(person);
          setModalVisible(true);
          setSpinning(false);
        }
      }, currentDelay);

      timeouts.current.push(t);
    });
  };

  const handleConfirmWinner = () => {
    if (hasWonAnyPrize(tempWinner)) {
      alert("Người này đã trúng giải rồi! Không thể xác nhận.");
      return;
    }

    const newWinners = {
      ...winners,
      [currentPrize]: [...winners[currentPrize], tempWinner]
    };

    const updatedParticipants = participants.filter((p) =>
      !isSamePerson(p, tempWinner) && !hasWonAnyPrize(p)
    );
    setParticipants(updatedParticipants);
    setWinners(newWinners);

    setModalVisible(false);
    setDisplayName("");

    const currentWinnersCount = newWinners[currentPrize].length;
    const requiredCount = prizeConfig[currentPrize].count;

    if (currentWinnersCount >= requiredCount) {
      const nextIndex = prizeOrder.indexOf(currentPrize) + 1;
      if (nextIndex < prizeOrder.length) {
        setCurrentPrize(prizeOrder[nextIndex]);
      } else {
        setShowWinners(true);
      }
    }
  };

  const handleReplay = () => {
    if (tempWinner && !isRejected(tempWinner)) {
      setAllRejectedPersons([...allRejectedPersons, tempWinner]);
    }

    setTempWinner(null);
    setModalVisible(false);
    setDisplayName("");
  };

  const getGender = (gender) => {
    if (!gender) return "";

    const g = String(gender).trim().toLowerCase();

    if (g === "nam") {
      return "Ông: ";
    } else if (g === "nữ" || g === "nữ") {
      return "Bà: ";
    }
    return "";
  };

  // Hàm để chuyển từ màn hình giới thiệu sang màn hình quay
  const handleStartGame = () => {
    setIsGameStarted(true);
  }

  return (
    <div
      style={{
        textAlign: "center",
        fontFamily: "Arial",
        color: "#333",
        backgroundImage: `url(${background})`,
        backgroundSize: "contain",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
        minHeight: "100vh",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh", // Sử dụng minHeight để căn giữa theo chiều dọc tốt hơn
          paddingTop: participants.length > 0 ? "20px" : 0,
          paddingBottom: "20px"
        }}
      >
        {/* Tiêu đề chung khi chưa bắt đầu hoặc đã xong */}
        {winners.nhat.length > 0 && showWinners && (
          <h1
            style={{
              fontSize: 45,
              color: "#00C0FF",
              background: "white",
              padding: "8px 25px",
              borderRadius: "10px",
              fontWeight: "bold",
            }}
          >
            Kết quả trúng thưởng
          </h1>
        )}

        {/* Tiêu đề khi chưa có dữ liệu */}
        {winners.nhat.length === 0 && participants.length === 0 && (
          <h1
            style={{
              fontSize: 40,
              color: "#00C0FF",
              background: "white",
              padding: "15px 25px",
              borderRadius: "10px",
              fontWeight: "bold",
            }}
          >
            Quay số trúng thưởng
          </h1>
        )}

        {/* Nút upload file */}
        {!participants.length && (
          <div style={{ marginTop: 30 }}>
            <label
              htmlFor="upload-excel"
              style={{
                display: "inline-block",
                padding: "12px 24px",
                backgroundColor: "#722ed1",
                color: "#fff",
                borderRadius: 8,
                cursor: "pointer",
                fontWeight: "bold",
                boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
                transition: "background 0.3s",
              }}
              onMouseOver={(e) => (e.target.style.backgroundColor = "#9254de")}
              onMouseOut={(e) => (e.target.style.backgroundColor = "#722ed1")}
            >
              📂 Tải danh sách khách mời tham dự
            </label>
            <input
              id="upload-excel"
              type="file"
              accept=".xlsx"
              onChange={loadExcel}
              style={{ display: "none" }}
            />
          </div>
        )}

        {/* --- Màn hình giới thiệu trước khi bắt đầu --- */}
      {participants.length > 0 && !isGameStarted && !showWinners && (
        <div style={{
          width: "90%",
          marginTop: "80px",
          maxWidth: "1100px", 
          padding: "30px",    
          background: "rgba(0,0,0,0.6)",
          borderRadius: "20px",
          backdropFilter: "blur(10px)",
          animation: "fadeIn 0.5s ease-in"
        }}>
          {/* Tiêu đề lớn hơn */}
          <h2 style={{ 
            color: "#fff", 
            fontSize: "40px", // Tăng từ 32px lên 40px
            marginBottom: "30px", 
            textTransform: "uppercase", 
            textShadow: "0 0 15px #00C0FF", 
            borderBottom: "1px solid rgba(255,255,255,0.3)", 
            paddingBottom: "15px" 
          }}>
            Danh sách giải thưởng
          </h2>

          <div style={{ display: "flex", justifyContent: "center", gap: "20px", flexWrap: "wrap" }}>
            {/* Render các thẻ giải thưởng */}
            {["nhat", "nhi", "ba", "tu"].map((key) => (
              <div key={key} style={{
                background: "rgba(255,255,255,0.95)",
                borderRadius: "16px",
                padding: "20px",      
                width: "240px", 
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                boxShadow: "0 8px 20px rgba(0,0,0,0.4)",
                transform: "translateY(0)",
                transition: "transform 0.3s"
              }}
                onMouseEnter={(e) => e.currentTarget.style.transform = "translateY(-5px)"}
                onMouseLeave={(e) => e.currentTarget.style.transform = "translateY(0)"}
              >
                
                <img src={getPrizeImage(key)} alt={key} style={{ height: "100px", objectFit: "contain", marginBottom: "15px" }} />

          
                {/* Tên giải lớn hơn */}
                <h3 style={{ 
                  color: "#d4380d", 
                  fontWeight: "bold", 
                  fontSize: "24px", // Tăng từ 18px lên 24px
                  margin: "0 0 10px 0" 
                }}>
                  {prizeConfig[key].label}
                </h3>

                {/* Tên quà tặng lớn hơn */}
                <div style={{ 
                  fontSize: "16px", // Tăng từ 13px lên 16px
                  color: "#333", 
                  minHeight: "40px", 
                  display: "flex", 
                  alignItems: "center", 
                  textAlign: "center", 
                  justifyContent: "center", 
                  marginBottom: "15px", 
                  lineHeight: "1.3",
                  fontWeight: "500"
                }}>
                  {prizeConfig[key].name.split(":")[1]}
                </div>

                {/* ĐÃ XÓA PHẦN HIỂN THỊ GIÁ TIỀN TẠI ĐÂY */}

                {/* Số lượng lớn hơn */}
                <div style={{ 
                  background: "#1890ff", 
                  color: "white", 
                  padding: "8px 20px", 
                  borderRadius: "20px", 
                  fontWeight: "bold", 
                  fontSize: "16px" // Tăng từ 14px lên 16px
                }}>
                  Số lượng: {prizeConfig[key].count}
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: "40px", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ 
              color: "white", 
              fontSize: "18px", // Tăng từ 16px lên 18px
              marginBottom: "20px", 
              background: "rgba(255,255,255,0.2)", 
              padding: "10px 20px", 
              borderRadius: "30px" 
            }}>
              Tổng số khách mời : <b>{participants.length}</b>
            </div>
            <button
              onClick={handleStartGame}
              style={{
                padding: "15px 50px", // Button to hơn
                fontSize: "22px",     // Font button to hơn
                fontWeight: "bold",
                color: "white",
                background: "linear-gradient(to right, #f5222d, #ff7875)",
                border: "none",
                borderRadius: "50px",
                cursor: "pointer",
                boxShadow: "0 0 20px rgba(245, 34, 45, 0.6)",
                transition: "all 0.2s",
                textTransform: "uppercase"
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = "scale(1.05)";
                e.target.style.boxShadow = "0 0 30px rgba(245, 34, 45, 0.8)";
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = "scale(1)";
                e.target.style.boxShadow = "0 0 20px rgba(245, 34, 45, 0.6)";
              }}
            >
              BẮT ĐẦU QUAY THƯỞNG 🚀
            </button>
          </div>
        </div>
      )}
        {/* --- PHẦN QUAY SỐ CHÍNH THỨC --- */}
        {participants.length > 0 && isGameStarted && !showWinners && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "20px",
              // width: "100%",
              width: "45%",            // Chỉ chiếm khoảng 45% chiều rộng màn hình (để chừa bên phải)
              alignSelf: "flex-start", // Tự căn bản thân nó về phía đầu trục ngang (bên trái)
              marginLeft: "7%",        // Cách lề trái 5% cho đẹp
              marginTop: "50px",
            }}
          >
            {/* Prize Title - Glassmorphism Pill */}
            <h2
              style={{
                fontSize: 30,
                color: "#00FFFF",
                background: "rgba(255, 255, 255, 0.15)",
                backdropFilter: "blur(10px)",
                border: "1px solid rgba(255, 255, 255, 0.4)",
                padding: "12px 30px",
                borderRadius: "50px",
                fontWeight: "bold",
                textShadow: "0 0 10px rgba(0, 255, 255, 0.5), 0 2px 4px rgba(0,0,0,0.3)",
                margin: 0,
              }}
            >
              {prizeConfig[currentPrize].name}
              {winners[currentPrize].length > 0 && (
                <span style={{ fontSize: 20, marginLeft: 10, opacity: 0.9 }}>
                  ({winners[currentPrize].length}/{prizeConfig[currentPrize].count})
                </span>
              )}
            </h2>

            {/* Candidate Name Slot - HUD Display */}
            <div
              style={{
                height: 70,
                width: 450,
                margin: "0 auto",
                border: "2px solid #1890ff",
                borderRadius: "12px",
                fontSize: 28,
                lineHeight: "70px",
                background: "rgba(0, 0, 0, 0.3)",
                backdropFilter: "blur(10px)",
                boxShadow: "0 0 20px rgba(24, 144, 255, 0.5), inset 0 0 20px rgba(24, 144, 255, 0.1)",
                color: "#FFD700",
                fontWeight: "bold",
                textAlign: "center",
                textShadow: "0 0 10px rgba(255, 215, 0, 0.8)",
                letterSpacing: "1px",
              }}
            >
              {displayName || "---"}
            </div>

            {/* Spin Button - Gradient with Hover */}
            <button
              onClick={spin}
              disabled={spinning || winners[currentPrize].length >= prizeConfig[currentPrize].count}
              style={{
                padding: "14px 40px",
                fontSize: 18,
                background: (spinning || winners[currentPrize].length >= prizeConfig[currentPrize].count)
                  ? "linear-gradient(135deg, #666 0%, #888 100%)"
                  : "linear-gradient(135deg, #1890ff 0%, #722ed1 100%)",
                color: "#fff",
                border: "none",
                borderRadius: "12px",
                cursor: (spinning || winners[currentPrize].length >= prizeConfig[currentPrize].count) ? "not-allowed" : "pointer",
                boxShadow: (spinning || winners[currentPrize].length >= prizeConfig[currentPrize].count)
                  ? "0 4px 10px rgba(0,0,0,0.2)"
                  : "0 4px 15px rgba(24, 144, 255, 0.4), 0 0 20px rgba(114, 46, 209, 0.3)",
                fontWeight: "bold",
                transition: "all 0.3s ease",
                transform: "scale(1)",
              }}
              onMouseEnter={(e) => {
                if (!spinning && winners[currentPrize].length < prizeConfig[currentPrize].count) {
                  e.target.style.transform = "scale(1.05)";
                  e.target.style.boxShadow = "0 6px 20px rgba(24, 144, 255, 0.6), 0 0 30px rgba(114, 46, 209, 0.5)";
                }
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = "scale(1)";
                e.target.style.boxShadow = (spinning || winners[currentPrize].length >= prizeConfig[currentPrize].count)
                  ? "0 4px 10px rgba(0,0,0,0.2)"
                  : "0 4px 15px rgba(24, 144, 255, 0.4), 0 0 20px rgba(114, 46, 209, 0.3)";
              }}
            >
              {spinning
                ? "Đang quay..."
                : winners[currentPrize].length >= prizeConfig[currentPrize].count
                  ? `Đã đủ ${prizeConfig[currentPrize].label}`
                  : `Quay ${prizeConfig[currentPrize].label} (${winners[currentPrize].length + 1}/${prizeConfig[currentPrize].count})`}
            </button>

            {/* Product Image - Card Style with Glow */}
            <div
              style={{
                marginTop: "10px",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <img
                src={getPrizeImage(currentPrize)}
                alt="Phần thưởng"
                style={{
                  maxWidth: 350,
                  borderRadius: "24px",
                  boxShadow: "0 0 20px rgba(255, 255, 255, 0.3), 0 10px 30px rgba(0,0,0,0.3)",
                  transition: "transform 0.3s ease",
                }}
                onMouseEnter={(e) => {
                  e.target.style.transform = "scale(1.02)";
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = "scale(1)";
                }}
              />
            </div>
          </div>
        )}

        {/* --- Màn hình Kết quả cuối cùng (Tên người in hoa) --- */}
        {showWinners && (
          <div
            style={{
              position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
              display: "flex", justifyContent: "center", alignItems: "center",
              zIndex: 1000, 
              background: "rgba(0,0,0,0.75)", 
              backdropFilter: "blur(8px)"
            }}
          >
            <div
              style={{
                width: "95%", 
                maxWidth: "1100px", 
                background: "rgba(255, 255, 255, 0.95)", 
                borderRadius: "20px",
                padding: "20px",
                boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "15px", 
                maxHeight: "95vh", 
                overflowY: "auto", 
                animation: "zoomIn 0.4s ease-out"
              }}
            >
                {/* Tiêu đề */}
                <h2 style={{ 
                    color: "#d4380d", 
                    fontSize: "28px", 
                    margin: "0", 
                    textTransform: "uppercase", 
                    fontWeight: "900",
                    borderBottom: "2px solid #ffccc7",
                    paddingBottom: "10px",
                    width: "100%",
                    textAlign: "center",
                    letterSpacing: "1px",
                    fontFamily: "roboto, sans-serifq"
                }}>
                    🏆 Danh Sách Trúng Giải 🏆
                </h2>

                {/* --- TẦNG 1: GIẢI ĐẶC BIỆT (Màu Đỏ Hồng - Red) --- */}
                {winners.nhat.length > 0 && (
                    <div style={{ 
                        width: "60%", 
                        minWidth: "350px",
                        background: "linear-gradient(180deg, #fff1f0 0%, #fff 100%)",
                        border: "2px solid #ff7875",
                        borderRadius: "15px",
                        padding: "15px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        boxShadow: "0 10px 25px rgba(255, 77, 79, 0.2)"
                    }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "15px" }}>
                            <img src={getPrizeImage("nhat")} alt="" style={{ height: "80px", objectFit: "contain", filter: "drop-shadow(0 5px 5px rgba(0,0,0,0.1))" }} />
                            <div style={{ textAlign: "left" }}>
                                <h3 style={{ color: "#cf1322", fontWeight: "bold", fontSize: "22px", margin: 0, textTransform: "uppercase" }}>
                                    {prizeConfig.nhat.label}
                                </h3>
                                <div style={{ fontSize: "18px", color: "#555", fontWeight: "500", lineHeight: "1.4" }}>
                                    {prizeConfig.nhat.name.split(":")[1]}
                                </div>
                            </div>
                        </div>
                        
                        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "8px" }}>
                             {winners.nhat.map((winner, idx) => (
                                 <div key={idx} style={{ 
                                     background: "#fff", 
                                     padding: "10px 20px", 
                                     borderRadius: "10px", 
                                     color: "#cf1322",
                                     fontWeight: "bold",
                                     fontSize: "18px",
                                     textAlign: "center",
                                     border: "1px solid #ffccc7",
                                     boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
                                     display: "flex", justifyContent: "center", alignItems: "center", gap: "10px"
                                 }}>
                                     {/* IN HOA TÊN Ở ĐÂY */}
                                     <span>{getGender(winner.gioitinh)} {winner.name?.toUpperCase()}</span>
                                     <span style={{ fontSize: "14px", fontWeight: "normal", color: "#666", paddingLeft: "10px", borderLeft: "1px solid #ffccc7" }}>
                                        {winner.congty}
                                     </span>
                                 </div>
                             ))}
                        </div>
                    </div>
                )}

                {/* --- TẦNG 2: CÁC GIẢI CÒN LẠI (Khác màu nhau) --- */}
                <div style={{ 
                    display: "grid", 
                    gridTemplateColumns: "repeat(3, 1fr)", 
                    gap: "15px",
                    width: "100%"
                }}>
                    {/* Map qua Nhất, Nhì, Ba */}
                    {["nhi", "ba", "tu"].map((key) => {
                        // Cấu hình màu sắc riêng cho từng giải
                        const styles = {
                            nhi: { // Giải Nhất: Vàng Cam (Gold)
                                bg: "#fff7e6", 
                                border: "#ffd591", 
                                title: "#d46b08",
                                subtext: "#fa8c16",
                            },
                            ba: { // Giải Nhì: Xanh Dương (Blue)
                                bg: "#e6f7ff", 
                                border: "#91d5ff", 
                                title: "#096dd9",
                                subtext: "#1890ff"
                            },
                            tu: { // Giải Ba: Xanh Lá (Green)
                                bg: "#f6ffed", 
                                border: "#b7eb8f", 
                                title: "#389e0d",
                                subtext: "#52c41a"
                            }
                        }[key];

                        return (
                         <div key={key} style={{ 
                             background: styles.bg, 
                             border: `1px solid ${styles.border}`,
                             borderRadius: "12px",
                             padding: "15px",
                             display: "flex",
                             flexDirection: "column",
                             alignItems: "center",
                             boxShadow: "0 5px 15px rgba(0,0,0,0.05)"
                         }}>
                             {/* Header nhỏ */}
                             <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "10px", textAlign: "center" }}>
                                <img src={getPrizeImage(key)} alt="" style={{ height: "60px", objectFit: "contain", marginBottom: "5px" }} />
                                <div style={{ color: styles.title, fontWeight: "bold", fontSize: "18px", textTransform: "uppercase" }}>
                                    {prizeConfig[key].label}
                                </div>
                                <div style={{ fontSize: "18px", color: "#666",  lineHeight: "1.5", maxWidth: "90%",whiteSpace:"nowrap" }}>
                                    {prizeConfig[key].name.split(":")[1]}
                                </div>
                             </div>

                             {/* Danh sách người trúng */}
                             <div style={{ width: "100%", maxHeight: "200px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px" }}>
                                {winners[key].length > 0 ? (
                                    winners[key].map((winner, idx) => (
                                        <div key={idx} style={{ 
                                            background: "#fff", 
                                            padding: "8px 10px", 
                                            borderRadius: "6px", 
                                            border: `1px solid ${styles.border}`,
                                            fontSize: "14px",
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center"
                                        }}>
                                            {/* IN HOA TÊN Ở ĐÂY */}
                                            <span style={{ fontWeight: "600", color: "#333" }}>
                                                {getGender(winner.gioitinh)} {winner.name?.toUpperCase()}
                                            </span>
                                            
                                            <span style={{ fontSize: "12px", color: "#888", fontStyle: "italic", maxWidth: "40%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                                {winner.congty}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <div style={{ padding: "10px", textAlign: "center", color: "#999", fontSize: "13px", fontStyle: "italic" }}>Chưa có kết quả</div>
                                )}
                             </div>
                         </div>
                        );
                    })}
                </div>

                {/* Footer nút bấm */}
             
            </div>
          </div>
        )}
      </div>

     <Modal
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        closable={false}
        maskClosable={false}
        width={750} // 👈 Tăng chiều rộng lên 750px
        footer={null}
        centered
        zIndex={10001}
        bodyStyle={{
          padding: 0,
          background: "transparent",
          boxShadow: "none"
        }}
        modalRender={(modal) => (
            <div style={{ 
                background: "linear-gradient(135deg, #ffffff 0%, #f0f2f5 100%)", 
                borderRadius: "20px", // Bo góc to hơn
                padding: "30px",      // Padding to hơn
                border: "3px solid #fff",
                boxShadow: "0 20px 50px rgba(0,0,0,0.5), 0 0 0 5px rgba(255, 215, 0, 0.4)",
                textAlign: "center",
                position: "relative",
                overflow: "hidden",
                pointerEvents: "auto"
            }}>
                {/* Trang trí nền mờ (cũng cho to lên) */}
                <div style={{ position: "absolute", top: "-40px", left: "-40px", width: "150px", height: "150px", background: "radial-gradient(circle, rgba(255,215,0,0.15) 0%, rgba(255,255,255,0) 70%)", borderRadius: "50%", pointerEvents: "none" }}></div>
                <div style={{ position: "absolute", bottom: "-40px", right: "-40px", width: "180px", height: "180px", background: "radial-gradient(circle, rgba(255,0,0,0.08) 0%, rgba(255,255,255,0) 70%)", borderRadius: "50%", pointerEvents: "none" }}></div>

                {/* Tiêu đề */}
                <h2 style={{ 
                    fontSize: "38px", // 👈 Tăng font
                    fontWeight: "900", 
                    textTransform: "uppercase", 
                    margin: "0 0 10px 0",
                    background: "linear-gradient(to right, #cf1322, #d48806)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    letterSpacing: "2px"
                }}>
                    🎉 CHÚC MỪNG CHIẾN THẮNG 🎉
                </h2>
                
                <div style={{ color: "#666", fontSize: "22px", marginBottom: "25px" }}> {/* 👈 Tăng font & margin */}
                    Người trúng giải <b>{prizeConfig[currentPrize].label}</b> là:
                </div>

                {/* Khối Card */}
                <div style={{ 
                    background: "#fff", 
                    borderRadius: "16px", 
                    padding: "25px",      // 👈 Tăng padding
                    boxShadow: "0 8px 20px rgba(0,0,0,0.08)",
                    marginBottom: "30px", // 👈 Tăng margin bottom
                    border: "1px solid #eee",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center"
                }}>
                    <img 
                        src={getPrizeImage(currentPrize)} 
                        alt="Prize" 
                        style={{ height: "110px", objectFit: "contain", marginBottom: "15px", filter: "drop-shadow(0 5px 8px rgba(0,0,0,0.15))" }} // 👈 Tăng kích thước ảnh
                    />

                    <div style={{ 
                        fontSize: "36px", // 👈 Tên người trúng cực to
                        fontWeight: "bold", 
                        color: "#1890ff", 
                        textTransform: "uppercase",
                        marginBottom: "5px",
                        lineHeight: "1.2"
                    }}>
                        {getGender(tempWinner?.gioitinh)} {tempWinner?.name}
                    </div>
                    
                    <div style={{ fontSize: "24px", color: "#555", fontWeight: "500" }}> {/* 👈 Tên công ty to hơn */}
                        {tempWinner?.congty}
                    </div>

                    <div style={{ 
                        marginTop: "15px", 
                        padding: "8px 20px", // 👈 Nút giải thưởng to hơn
                        background: "#fff7e6", 
                        color: "#d46b08", 
                        borderRadius: "20px", 
                        fontSize: "18px",    // 👈 Font to hơn
                        fontWeight: "bold",
                        border: "2px solid #ffd591"
                    }}>
                        🎁 {prizeConfig[currentPrize].name.split(":")[1]}
                    </div>
                </div>

                {/* Nút bấm */}
                <div style={{ display: "flex", justifyContent: "center", gap: "20px", position: "relative", zIndex: 10 }}>
                    <button
                        onClick={handleReplay}
                        style={{
                            padding: "15px 35px", // 👈 Nút to hơn
                            borderRadius: "30px",
                            border: "none",
                            background: "#f5f5f5",
                            color: "#666",
                            fontWeight: "bold",
                            fontSize: "20px",     // 👈 Font nút to hơn
                            cursor: "pointer",
                            transition: "all 0.2s"
                        }}
                        onMouseEnter={(e) => { e.target.style.background = "#e6e6e6"; }}
                        onMouseLeave={(e) => { e.target.style.background = "#f5f5f5"; }}
                    >
                        Quay lại
                    </button>

                    <button
                        onClick={handleConfirmWinner}
                        style={{
                            padding: "15px 45px", // 👈 Nút to hơn
                            borderRadius: "30px",
                            border: "none",
                            background: "linear-gradient(to right, #52c41a, #73d13d)",
                            color: "#fff",
                            fontWeight: "bold",
                            fontSize: "20px",     // 👈 Font nút to hơn
                            cursor: "pointer",
                            transition: "all 0.2s",
                            boxShadow: "0 6px 15px rgba(82, 196, 26, 0.4)"
                        }}
                        onMouseEnter={(e) => { e.target.style.transform = "scale(1.05)"; }}
                        onMouseLeave={(e) => { e.target.style.transform = "scale(1)"; }}
                    >
                        Xác nhận & Tiếp tục
                    </button>
                </div>
            </div>
        )}
      >
      </Modal>
    </div>
  );
}

export default App;