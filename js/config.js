// 数据库配置文件
// TODO: 请将下面的配置替换为您的 Supabase 实际配置

const CONFIG = {
    // Supabase配置 - 请替换为您的实际配置
    SUPABASE_URL: 'https://dbqplxjzwxenkowvmsfr.supabase.co',  // ✅ 已更新
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRicXBseGp6d3hlbmtvd3Ztc2ZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkyMTM2MTIsImV4cCI6MjA3NDc4OTYxMn0.Siz9gPeDRxAdbPiNzkPTubXHgQerJTSycRg2k1kJ3Fo',              // ✅ 已配置
    
    // 启用云端模式实现真正的跨设备数据共享
    IS_LOCAL: false,  // 设置为云端模式，支持手机数据和任何网络访问
    
    // API端点
    API_BASE_URL: window.location.hostname === 'localhost' 
        ? 'http://localhost:8080' 
        : 'https://dbqplxjzwxenkowvmsfr.supabase.co'  // ✅ 已更新
};

// 导出配置
window.CONFIG = CONFIG;

// 配置验证
if (!CONFIG.IS_LOCAL) {
    if (CONFIG.SUPABASE_URL.includes('your-project') || 
        CONFIG.SUPABASE_ANON_KEY.includes('your-anon')) {
        console.warn('⚠️ 请在 js/config.js 中配置您的 Supabase 信息');
    }
}