// 跨设备数据同步管理器
class CrossDeviceSync {
    constructor() {
        this.syncStatus = 'disconnected';
        this.lastSyncTime = null;
        this.autoSyncInterval = null;
        this.eventListeners = [];
        
        this.init();
    }
    
    init() {
        console.log('🔄 初始化跨设备数据同步管理器');
        
        // 定期检查同步状态
        this.startAutoSync();
        
        // 监听网络状态变化
        window.addEventListener('online', () => this.handleNetworkChange(true));
        window.addEventListener('offline', () => this.handleNetworkChange(false));
        
        // 监听页面可见性变化（切换回应用时同步数据）
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                this.syncData();
            }
        });
        
        // 创建同步状态指示器
        this.createSyncIndicator();
    }
    
    // 创建同步状态指示器
    createSyncIndicator() {
        const indicator = document.createElement('div');
        indicator.id = 'sync-indicator';
        indicator.innerHTML = `
            <div class="sync-status">
                <div class="sync-icon">🔄</div>
                <div class="sync-text">检查连接中...</div>
                <div class="sync-time"></div>
            </div>
        `;
        
        // 添加样式
        const style = document.createElement('style');
        style.textContent = `
            #sync-indicator {
                position: fixed;
                top: 10px;
                left: 10px;
                background: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 8px 12px;
                border-radius: 20px;
                font-size: 12px;
                z-index: 1000;
                backdrop-filter: blur(10px);
                border: 1px solid rgba(255, 255, 255, 0.2);
                transition: all 0.3s ease;
            }
            
            .sync-status {
                display: flex;
                align-items: center;
                gap: 6px;
            }
            
            .sync-icon {
                animation: none;
                font-size: 14px;
            }
            
            .sync-icon.syncing {
                animation: spin 1s linear infinite;
            }
            
            @keyframes spin {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
            
            .sync-text {
                font-weight: 500;
            }
            
            .sync-time {
                opacity: 0.7;
                font-size: 10px;
            }
            
            #sync-indicator.connected {
                background: rgba(40, 167, 69, 0.9);
            }
            
            #sync-indicator.syncing {
                background: rgba(255, 193, 7, 0.9);
            }
            
            #sync-indicator.error {
                background: rgba(220, 53, 69, 0.9);
            }
        `;
        
        document.head.appendChild(style);
        document.body.appendChild(indicator);
        
        this.indicator = indicator;
    }
    
    // 更新同步状态显示
    updateIndicator(status, message, showTime = true) {
        if (!this.indicator) return;
        
        const icon = this.indicator.querySelector('.sync-icon');
        const text = this.indicator.querySelector('.sync-text');
        const time = this.indicator.querySelector('.sync-time');
        
        // 移除所有状态类
        this.indicator.className = '';
        icon.className = 'sync-icon';
        
        switch (status) {
            case 'connected':
                this.indicator.classList.add('connected');
                icon.textContent = '✅';
                break;
            case 'syncing':
                this.indicator.classList.add('syncing');
                icon.classList.add('syncing');
                icon.textContent = '🔄';
                break;
            case 'error':
                this.indicator.classList.add('error');
                icon.textContent = '❌';
                break;
            case 'offline':
                icon.textContent = '📴';
                break;
            default:
                icon.textContent = '🔄';
        }
        
        text.textContent = message;
        
        if (showTime && this.lastSyncTime) {
            time.textContent = new Date(this.lastSyncTime).toLocaleTimeString();
        } else {
            time.textContent = '';
        }
        
        this.syncStatus = status;
    }
    
    // 启动自动同步
    startAutoSync() {
        // 每30秒自动同步一次数据
        this.autoSyncInterval = setInterval(() => {
            this.syncData();
        }, 30000);
        
        // 立即执行一次同步
        setTimeout(() => this.syncData(), 1000);
    }
    
    // 停止自动同步
    stopAutoSync() {
        if (this.autoSyncInterval) {
            clearInterval(this.autoSyncInterval);
            this.autoSyncInterval = null;
        }
    }
    
    // 处理网络状态变化
    handleNetworkChange(isOnline) {
        if (isOnline) {
            console.log('🌐 网络已连接，开始同步数据');
            this.updateIndicator('syncing', '重新连接中...');
            setTimeout(() => this.syncData(), 500);
        } else {
            console.log('📴 网络已断开');
            this.updateIndicator('offline', '离线模式');
        }
    }
    
    // 同步数据
    async syncData() {
        if (!navigator.onLine) {
            this.updateIndicator('offline', '离线模式');
            return;
        }
        
        try {
            this.updateIndicator('syncing', '同步数据中...');
            
            if (!window.db || window.db.isLocal) {
                this.updateIndicator('connected', '本地模式');
                return;
            }
            
            // 测试数据库连接
            const { data, error } = await window.db.supabase
                .from('users')
                .select('count')
                .limit(1);
            
            if (error) {
                throw error;
            }
            
            this.lastSyncTime = new Date();
            this.updateIndicator('connected', '云端已连接');
            
            // 触发数据刷新事件
            this.notifySync();
            
        } catch (error) {
            console.error('🚫 数据同步失败:', error);
            this.updateIndicator('error', '同步失败');
        }
    }
    
    // 通知同步完成
    notifySync() {
        const event = new CustomEvent('dataSynced', {
            detail: {
                timestamp: this.lastSyncTime,
                status: this.syncStatus
            }
        });
        window.dispatchEvent(event);
    }
    
    // 手动触发同步
    async forcSync() {
        console.log('🔄 手动触发数据同步');
        await this.syncData();
    }
}

// 创建全局同步管理器实例
window.syncManager = new CrossDeviceSync();

// 导出同步管理器
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CrossDeviceSync;
}