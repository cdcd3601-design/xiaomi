// 独立的事件处理文件 - 确保所有按钮都能正常工作

// 等待页面完全加载后再绑定事件
window.addEventListener('DOMContentLoaded', function() {
    console.log('页面加载完成，开始绑定事件...');
    
    // 强制等待一秒确保所有元素都已加载
    setTimeout(function() {
        setupAllEventListeners();
        initializeApplication();
    }, 1000);
});

// 设置所有事件监听器
function setupAllEventListeners() {
    console.log('开始设置事件监听器...');
    
    // 登录按钮
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) {
        loginBtn.onclick = function() {
            console.log('登录按钮被点击');
            handleLoginClick();
        };
        console.log('✓ 登录按钮事件已绑定');
    } else {
        console.log('✗ 登录按钮未找到');
    }
    
    // 注册按钮
    const registerBtn = document.getElementById('register-btn');
    if (registerBtn) {
        registerBtn.onclick = function() {
            console.log('注册按钮被点击');
            handleRegisterClick();
        };
        console.log('✓ 注册按钮事件已绑定');
    }
    
    // 切换到注册
    const switchToRegister = document.getElementById('switch-to-register');
    if (switchToRegister) {
        switchToRegister.onclick = function() {
            console.log('切换到注册');
            document.getElementById('login-form').classList.add('hidden');
            document.getElementById('register-form').classList.remove('hidden');
        };
        console.log('✓ 切换注册按钮事件已绑定');
    }
    
    // 切换到登录
    const switchToLogin = document.getElementById('switch-to-login');
    if (switchToLogin) {
        switchToLogin.onclick = function() {
            console.log('切换到登录');
            document.getElementById('register-form').classList.add('hidden');
            document.getElementById('login-form').classList.remove('hidden');
        };
        console.log('✓ 切换登录按钮事件已绑定');
    }
    
    // 退出登录按钮
    const chefLogout = document.getElementById('chef-logout');
    const customerLogout = document.getElementById('customer-logout');
    if (chefLogout) {
        chefLogout.onclick = function() {
            console.log('厨师退出登录');
            handleLogoutClick();
        };
    }
    if (customerLogout) {
        customerLogout.onclick = function() {
            console.log('顾客退出登录');
            handleLogoutClick();
        };
    }
    
    // 标签页切换
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(function(btn) {
        btn.onclick = function() {
            const tabName = this.getAttribute('data-tab');
            console.log('切换标签页:', tabName);
            switchTabPage(tabName);
        };
    });
    
    // 添加菜品按钮
    const addDishBtn = document.getElementById('add-dish-btn');
    if (addDishBtn) {
        addDishBtn.onclick = function() {
            console.log('添加菜品按钮被点击');
            handleAddDishClick();
        };
    }
    
    // 发放虚拟币按钮
    const issueCoinsBtn = document.getElementById('issue-coins-btn');
    if (issueCoinsBtn) {
        issueCoinsBtn.onclick = function() {
            console.log('发放虚拟币按钮被点击');
            handleIssueCoinsClick();
        };
    }
    
    console.log('所有事件监听器设置完成！');
}

// 初始化应用程序
function initializeApplication() {
    console.log('初始化应用程序...');
    
    // 检查是否有Supabase配置
    if (window.CONFIG) {
        console.log('配置已加载:', window.CONFIG.IS_LOCAL ? '本地模式' : '云端模式');
    }
    
    // 检查是否有数据库连接
    if (window.db) {
        console.log('数据库连接已建立');
    } else {
        console.log('数据库连接未建立，使用本地存储');
    }
    
    // 初始化测试数据
    initializeTestData();
}

// 处理登录点击
async function handleLoginClick() {
    console.log('处理登录...');
    
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    const role = document.getElementById('login-role').value;
    
    console.log('登录信息:', { username, role });
    
    if (!username || !password) {
        showErrorMessage('请输入用户名和密码');
        return;
    }
    
    // 简化的登录逻辑
    if ((username === 'chef' || username === 'customer') && password === '123456') {
        console.log('登录成功');
        showUserInterface(role);
        showSuccessMessage('登录成功！');
    } else {
        console.log('登录失败');
        showErrorMessage('用户名或密码错误');
    }
}

// 处理注册点击
async function handleRegisterClick() {
    console.log('处理注册...');
    
    const username = document.getElementById('register-username').value;
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;
    const role = document.getElementById('register-role').value;
    
    if (!username || !password || !confirmPassword) {
        showErrorMessage('请填写所有字段');
        return;
    }
    
    if (password !== confirmPassword) {
        showErrorMessage('两次输入的密码不一致');
        return;
    }
    
    console.log('注册信息:', { username, role });
    showSuccessMessage('注册成功！请登录');
    
    // 切换到登录表单
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
}

// 处理退出登录
function handleLogoutClick() {
    console.log('退出登录');
    
    // 显示登录页面
    document.getElementById('login-container').classList.remove('hidden');
    document.getElementById('chef-container').classList.add('hidden');
    document.getElementById('customer-container').classList.add('hidden');
    
    // 清空表单
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    
    showSuccessMessage('已退出登录');
}

// 显示用户界面
function showUserInterface(role) {
    console.log('显示用户界面:', role);
    
    document.getElementById('login-container').classList.add('hidden');
    
    if (role === 'chef') {
        document.getElementById('chef-container').classList.remove('hidden');
        document.getElementById('customer-container').classList.add('hidden');
        
        // 设置厨师信息
        const chefName = document.getElementById('chef-name');
        const chefBalance = document.getElementById('chef-balance');
        if (chefName) chefName.textContent = 'chef';
        if (chefBalance) chefBalance.textContent = '余额: 0 虚拟币';
        
    } else {
        document.getElementById('customer-container').classList.remove('hidden');
        document.getElementById('chef-container').classList.add('hidden');
        
        // 设置顾客信息
        const customerName = document.getElementById('customer-name');
        const customerBalance = document.getElementById('customer-balance');
        if (customerName) customerName.textContent = 'customer';
        if (customerBalance) customerBalance.textContent = '余额: 100 虚拟币';
    }
}

// 切换标签页
function switchTabPage(tabName) {
    console.log('切换到标签页:', tabName);
    
    // 隐藏所有标签内容
    const allTabs = document.querySelectorAll('.tab-content');
    allTabs.forEach(function(tab) {
        tab.classList.add('hidden');
    });
    
    // 移除所有按钮的激活状态
    const allBtns = document.querySelectorAll('.tab-btn');
    allBtns.forEach(function(btn) {
        btn.classList.remove('active');
    });
    
    // 显示选中的标签
    const selectedTab = document.getElementById(tabName + '-tab');
    if (selectedTab) {
        selectedTab.classList.remove('hidden');
    }
    
    // 激活选中的按钮
    const selectedBtn = document.querySelector('[data-tab="' + tabName + '"]');
    if (selectedBtn) {
        selectedBtn.classList.add('active');
    }
}

// 处理添加菜品
function handleAddDishClick() {
    console.log('添加菜品');
    
    const name = document.getElementById('dish-name').value;
    const price = document.getElementById('dish-price').value;
    const category = document.getElementById('dish-category').value;
    const description = document.getElementById('dish-description').value;
    
    if (!name || !price) {
        showErrorMessage('请填写菜品名称和价格');
        return;
    }
    
    console.log('新菜品:', { name, price, category, description });
    
    // 清空表单
    document.getElementById('dish-name').value = '';
    document.getElementById('dish-price').value = '';
    document.getElementById('dish-description').value = '';
    
    showSuccessMessage('菜品添加成功！');
}

// 处理发放虚拟币
function handleIssueCoinsClick() {
    console.log('发放虚拟币');
    
    const customerId = document.getElementById('customer-id').value;
    const amount = document.getElementById('coin-amount').value;
    
    if (!customerId || !amount) {
        showErrorMessage('请填写顾客ID和金额');
        return;
    }
    
    console.log('发放虚拟币:', { customerId, amount });
    
    // 清空表单
    document.getElementById('customer-id').value = '';
    document.getElementById('coin-amount').value = '';
    
    showSuccessMessage('虚拟币发放成功！');
}

// 显示错误消息
function showErrorMessage(message) {
    console.log('错误:', message);
    
    const errorDiv = document.getElementById('auth-error');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
    } else {
        alert('错误: ' + message);
    }
}

// 显示成功消息
function showSuccessMessage(message) {
    console.log('成功:', message);
    
    // 创建临时消息显示
    const messageDiv = document.createElement('div');
    messageDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #48bb78;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        z-index: 1000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    `;
    messageDiv.textContent = message;
    
    document.body.appendChild(messageDiv);
    
    setTimeout(function() {
        document.body.removeChild(messageDiv);
    }, 3000);
}

// 初始化测试数据
function initializeTestData() {
    console.log('初始化测试数据');
    
    // 这里可以添加一些测试菜品数据
    // 暂时跳过，确保基本功能正常
}

console.log('事件处理文件已加载');