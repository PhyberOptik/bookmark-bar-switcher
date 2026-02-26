const params = new URLSearchParams(window.location.search);
const barName = params.get('bar');
if (barName) {
    document.getElementById('barName').textContent = barName;
    document.title = `Active Bar: ${barName}`;
}
