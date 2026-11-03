import QRCode from 'qrcode';
import { VaultNetwork } from '../types';

/**
 * Helper to download Apple iOS / macOS .mobileconfig Wi-Fi profile
 * Adds the Wi-Fi network directly to the device with 1 tap.
 */
export function downloadWifiMobileConfig(network: VaultNetwork): boolean {
  try {
    const uuid = Math.random().toString(36).substring(2, 10);
    const cleanSsid = network.ssid.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const cleanPass = network.password.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const isNoPass = network.securityType === 'nopass';
    const encryptionType = isNoPass ? 'None' : network.securityType === 'WEP' ? 'WEP' : 'WPA';

    const configXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>PayloadDisplayName</key>
    <string>Wi-Fi: ${cleanSsid}</string>
    <key>PayloadIdentifier</key>
    <string>com.wifi.vault.${uuid}</string>
    <key>PayloadType</key>
    <string>Configuration</string>
    <key>PayloadUUID</key>
    <string>${uuid}-main</string>
    <key>PayloadVersion</key>
    <integer>1</integer>
    <key>PayloadContent</key>
    <array>
        <dict>
            <key>AutoJoin</key>
            <true/>
            <key>EncryptionType</key>
            <string>${encryptionType}</string>
            <key>HIDDEN_NETWORK</key>
            <${network.isHidden ? 'true' : 'false'}/>
            <key>Password</key>
            <string>${isNoPass ? '' : cleanPass}</string>
            <key>PayloadDisplayName</key>
            <string>Wi-Fi (${cleanSsid})</string>
            <key>PayloadIdentifier</key>
            <string>com.wifi.vault.${uuid}.profile</string>
            <key>PayloadType</key>
            <string>com.apple.wifi.managed</string>
            <key>PayloadUUID</key>
            <string>${uuid}-item</string>
            <key>PayloadVersion</key>
            <integer>1</integer>
            <key>SSID_STR</key>
            <string>${cleanSsid}</string>
        </dict>
    </array>
</dict>
</plist>`;

    const blob = new Blob([configXml], { type: 'application/x-apple-aspen-config' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${network.ssid.replace(/[^\w\d-_]/g, '_')}_WiFi.mobileconfig`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  } catch (err) {
    console.error('Failed to download mobileconfig:', err);
    return false;
  }
}

/**
 * Generates and downloads a high-resolution PNG image of the Wi-Fi QR Code card.
 */
export async function downloadWifiQrCard(network: VaultNetwork): Promise<boolean> {
  try {
    const isNoPass = network.securityType === 'nopass';
    const authType = isNoPass ? 'nopass' : network.securityType === 'WEP' ? 'WEP' : 'WPA';
    const wifiString = `WIFI:S:${network.ssid};T:${authType};P:${isNoPass ? '' : network.password};H:${network.isHidden ? 'true' : 'false'};;`;
    const qrDataUrl = await QRCode.toDataURL(wifiString, {
      margin: 2,
      width: 350,
      errorCorrectionLevel: 'M',
      color: { dark: '#020617', light: '#ffffff' },
    });

    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 760;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 760);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#020617');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 600, 760);

    // Cyan top accent line
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(0, 0, 600, 6);

    // Outer border
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 560, 720);

    // Title
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('بطاقة اتصال Wi-Fi سريعة', 300, 65);

    // Network Name
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(network.ssid, 300, 105);

    const subInfo: string[] = [];
    if (network.isHidden) subInfo.push('(شبكة مخفية)');
    if (network.securityType) {
      const secMap: Record<string, string> = {
        WPA2: 'WPA2-Personal',
        WPA3: 'WPA3-Personal',
        WPA_WPA2: 'WPA/WPA2',
        WEP: 'WEP',
        nopass: 'مفتوحة (Open)',
      };
      subInfo.push(secMap[network.securityType] || network.securityType);
    }

    if (subInfo.length > 0) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
      ctx.fillText(subInfo.join(' • '), 300, 130);
    }

    // Load and draw QR code
    const qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.src = qrDataUrl;
    await new Promise((resolve, reject) => {
      qrImg.onload = resolve;
      qrImg.onerror = reject;
    });

    const qrSize = 300;
    const qrX = (600 - qrSize) / 2;
    const qrY = subInfo.length > 0 ? 155 : 145;

    // Clean white rounded box
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32, 20);
    ctx.fill();

    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

    // Password section
    const passY = qrY + qrSize + 55;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px system-ui, -apple-system, sans-serif';
    ctx.fillText(isNoPass ? 'حالة الأمان:' : 'كلمة مرور الشبكة:', 300, passY);

    if (isNoPass) {
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
      ctx.fillText('شبكة مفتوحة (بدون كلمة سر)', 300, passY + 34);
    } else {
      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(network.password, 300, passY + 34);
    }

    // Footer note
    ctx.fillStyle = '#64748b';
    ctx.font = '13px system-ui, -apple-system, sans-serif';
    ctx.fillText('امسح الرمز بكاميرا الهاتف للاتصال التلقائي بالشبكة', 300, passY + 75);

    const link = document.createElement('a');
    link.download = `WiFi_${network.ssid.replace(/[^\w\d-_]/g, '_')}_QR.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch (err) {
    console.error('Failed to download QR card:', err);
    return false;
  }
}
