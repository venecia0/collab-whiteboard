
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const socket = io();

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let drawing = false;
let color = document.getElementById('colorPicker').value;
let size = document.getElementById('brushSize').value;
let eraseMode = false;


document.getElementById('colorPicker').oninput = e => color = e.target.value;
document.getElementById('brushSize').oninput = e => size = e.target.value;
document.getElementById('erase').onclick = () => eraseMode = !eraseMode;
document.getElementById('clear').onclick = () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  socket.emit('clear');
};

canvas.onmousedown = () => drawing = true;
canvas.onmouseup = () => drawing = false;
canvas.onmousemove = e => {
  if (!drawing) return;
  const x = e.clientX;
  const y = e.clientY;
  const drawData = {
    x, y,
    color: eraseMode ? '#FFFFFF' : color,
    size: size
  };
  drawOnCanvas(drawData);
  socket.emit('draw', drawData);
};

function drawOnCanvas({ x, y, color, size }) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
}

socket.on('draw', drawOnCanvas);
socket.on('clear', () => ctx.clearRect(0, 0, canvas.width, canvas.height));