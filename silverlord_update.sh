mkdir -p /volume1/homes/cmis/deploy
cat << 'EOF' > /volume1/homes/cmis/deploy/silverlord_update.sh
#!/bin/bash
set -e

OWNER="p581581"
REPO="silverlord"
APP_DIR="/volume1/homes/cmis/silverlord"
VERSION_FILE="/volume1/homes/cmis/deploy/current_version.txt"

# 1. 向 GitHub API 查詢最新 Release 的 Tag 名稱（例如 v1.0.1）
LATEST_TAG=$(curl -s "https://api.github.com/repos/$OWNER/$REPO/releases/latest" | grep -o '"tag_name": *"[^"]*"' | head -n 1 | cut -d'"' -f4)

# 若網路異常或尚未有任何 Release，直接安靜結束
if [ -z "$LATEST_TAG" ]; then
    exit 0
fi

# 2. 讀取本機目前已安裝的版本號
CURRENT_TAG=""
if [ -f "$VERSION_FILE" ]; then
    CURRENT_TAG=$(cat "$VERSION_FILE")
fi

# 3. 版本相同就不動作；發現新版本才執行更新
if [ "$LATEST_TAG" == "$CURRENT_TAG" ]; then
    exit 0
fi

echo "[$(date)] 發現新版本 $LATEST_TAG（目前版本：${CURRENT_TAG:-無}），開始下載更新..."
DOWNLOAD_URL="https://github.com/$OWNER/$REPO/releases/download/$LATEST_TAG/release.tar.gz"
curl -L -f "$DOWNLOAD_URL" -o /tmp/release.tar.gz

echo "[$(date)] 停止服務並替換執行檔..."
systemctl stop silverlord
rm -f "$APP_DIR/silverlord"
tar -xzvf /tmp/release.tar.gz -C "$APP_DIR"
rm -f /tmp/release.tar.gz
chmod +x "$APP_DIR/silverlord"

echo "[$(date)] 啟動服務..."
systemctl start silverlord

# 4. 記錄已更新的版本號
echo "$LATEST_TAG" > "$VERSION_FILE"
echo "[$(date)] 已成功更新至 $LATEST_TAG！"
EOF
chmod +x /volume1/homes/cmis/deploy/silverlord_update.sh