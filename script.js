// ใส่ Web App URL ของคุณที่นี่
const API_URL = 'https://script.google.com/macros/s/AKfycbxXVnA8xh1HIh04lxINAwVgE8lf2Xmf5Rcu81u6tWgSaynlva6DtfeeXEzbOurMk5tBMA/exec';

// ทำงานทันทีเมื่อหน้าเว็บโหลดเสร็จ
document.addEventListener('DOMContentLoaded', () => {
    checkLoginStatus();
});

// ตรวจสอบว่าเคยบันทึกชื่อไว้หรือไม่
function checkLoginStatus() {
    const savedName = localStorage.getItem('employeeName');
    const loginSection = document.getElementById('loginSection');
    const checkInSection = document.getElementById('checkInSection');
    const greetingText = document.getElementById('greetingText');

    if (savedName) {
        // ถ้ามีชื่อแล้ว ให้ซ่อนหน้าล็อกอิน และแสดงหน้าเช็คอิน
        loginSection.classList.add('hidden');
        checkInSection.classList.remove('hidden');
        greetingText.innerText = `สวัสดี, คุณ ${savedName}`;
    } else {
        // ถ้ายังไม่มีชื่อ ให้แสดงหน้าล็อกอิน
        loginSection.classList.remove('hidden');
        checkInSection.classList.add('hidden');
    }
}

// บันทึกชื่อลงเครื่อง
function saveName() {
    const nameInput = document.getElementById('employeeName').value.trim();
    if (!nameInput) {
        alert("กรุณากรอกชื่อก่อนเข้าใช้งานครับ");
        return;
    }

    localStorage.setItem('employeeName', nameInput);
    checkLoginStatus(); // อัปเดตหน้าจอ
}

// ล้างชื่อออกจากเครื่อง (ออกจากระบบ)
function logout() {
    if (confirm("ต้องการเปลี่ยนชื่อผู้ใช้ใช่หรือไม่?")) {
        localStorage.removeItem('employeeName');
        document.getElementById('employeeName').value = '';
        checkLoginStatus(); // อัปเดตหน้าจอ
    }
}

// แสดงข้อความสถานะ
function showStatus(message, type) {
    const statusBox = document.getElementById('statusMessage');
    statusBox.className = `status-box status-${type}`;
    statusBox.innerText = message;
}

// ฟังก์ชันเช็คอิน
function checkIn() {
    // ดึงชื่อจากที่บันทึกไว้ในเครื่อง
    const name = localStorage.getItem('employeeName');
    const checkInBtn = document.getElementById('checkInBtn');
    const btnText = document.getElementById('btnText');

    if (!name) {
        logout(); // ป้องกันกรณีข้อมูลหาย
        return;
    }

    checkInBtn.disabled = true;
    btnText.innerText = 'กำลังค้นหาพิกัด... 📍';
    showStatus('กำลังตรวจสอบตำแหน่งของคุณ...', 'info');

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                sendDataToSheet(name, lat, lng, checkInBtn, btnText);
            },
            (error) => {
                checkInBtn.disabled = false;
                btnText.innerText = 'คลิกเพื่อเช็คอิน';
                showStatus('❌ ไม่สามารถระบุตำแหน่งได้ กรุณาเปิด GPS', 'error');
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    } else {
        checkInBtn.disabled = false;
        btnText.innerText = 'คลิกเพื่อเช็คอิน';
        showStatus('❌ อุปกรณ์ไม่รองรับการระบุตำแหน่ง', 'error');
    }
}

// ส่งข้อมูลไป Google Sheet
async function sendDataToSheet(name, lat, lng, btn, btnText) {
    btnText.innerText = 'กำลังบันทึกข้อมูล... ⏳';
    showStatus('กำลังส่งข้อมูลเข้าระบบ...', 'info');

    const payload = {
        name: name,
        lat: lat,
        lng: lng
    };

    try {
        await fetch(API_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });

        // สำเร็จ
        showStatus('✅ เช็คอินสำเร็จ! ขอบคุณครับ', 'success');
        btnText.innerText = 'เช็คอินเรียบร้อย';

        // รีเซ็ตปุ่มกลับมาหลังผ่านไป 3 วินาที เผื่อต้องการกดอีก
        setTimeout(() => {
            btn.disabled = false;
            btnText.innerText = 'คลิกเพื่อเช็คอิน';
            document.getElementById('statusMessage').className = 'status-box hidden';
        }, 3000);

    } catch (error) {
        btn.disabled = false;
        btnText.innerText = 'คลิกเพื่อเช็คอิน';
        showStatus('❌ เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่', 'error');
        console.error('Error:', error);
    }
}