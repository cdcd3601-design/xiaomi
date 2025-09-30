// 云端版本的应用逻辑 - 适配现有功能到云端数据库

// 应用数据存储适配器 - 兼容本地和云端
const AppData = {
    // 存储键名常量
    STORAGE_KEYS: {
        USERS: 'users',
        DISHES: 'dishes',
        TRANSACTIONS: 'transactions',
        CURRENT_USER: 'currentUser',
        REMEMBERED_USER: 'rememberedUser',
        LAST_LOGIN_TIME: 'lastLoginTime',
        LAST_ACTIVITY_TIME: 'lastActivityTime',
        USER_SESSIONS: 'userSessions'
    },
    
    // 获取用户数据 - 云端适配
    getUsers: async function() {
        try {
            if (window.db.isLocal) {
                const users = localStorage.getItem(this.STORAGE_KEYS.USERS);
                return users ? JSON.parse(users) : [];
            } else {
                const { data, error } = await window.db.supabase
                    .from('users')
                    .select('*');
                return data || [];
            }
        } catch (error) {
            console.error('获取用户数据失败:', error);
            return [];
        }
    },
    
    // 保存用户数据 - 云端适配
    saveUsers: function(users) {
        if (window.db.isLocal) {
            localStorage.setItem(this.STORAGE_KEYS.USERS, JSON.stringify(users));
        }
        // 云端数据通过Database类的方法单独处理
        this.notifyDataChange(this.STORAGE_KEYS.USERS);
    },
    
    // 获取菜品数据 - 云端适配
    getDishes: async function() {
        try {
            return await window.db.getDishes();
        } catch (error) {
            console.error('获取菜品数据失败:', error);
            return [];
        }
    },
    
    // 保存菜品数据 - 云端适配
    saveDishes: function(dishes) {
        if (window.db.isLocal) {
            localStorage.setItem(this.STORAGE_KEYS.DISHES, JSON.stringify(dishes));
        }
        // 云端数据通过Database类的方法单独处理
        this.notifyDataChange(this.STORAGE_KEYS.DISHES);
    },
    
    // 获取交易记录 - 云端适配
    getTransactions: async function() {
        try {
            return await window.db.getOrders();
        } catch (error) {
            console.error('获取交易记录失败:', error);
            return [];
        }
    },
    
    // 保存交易记录 - 云端适配
    saveTransactions: function(transactions) {
        if (window.db.isLocal) {
            localStorage.setItem(this.STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
        }
        // 云端数据通过Database类的方法单独处理
        this.notifyDataChange(this.STORAGE_KEYS.TRANSACTIONS);
    },
    
    // 数据变更通知
    notifyDataChange: function(key, fromStorageEvent = false) {
        const event = new CustomEvent('dataChanged', {
            detail: {
                key: key,
                timestamp: new Date().getTime(),
                fromStorageEvent: fromStorageEvent
            }
        });
        window.dispatchEvent(event);
    },
    
    // 生成唯一ID
    generateId: function() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    
    // 初始化示例数据 - 云端适配
    initSampleData: async function() {
        try {
            if (window.db.isLocal) {
                // 本地模式：直接创建测试用户
                const existingUsers = JSON.parse(localStorage.getItem('users') || '[]');
                if (existingUsers.length === 0) {
                    console.log('📋 初始化本地测试数据...');
                    const testUsers = [
                        {
                            id: '1',
                            username: 'chef',
                            password: '123456',
                            role: 'chef',
                            balance: 0,
                            createdAt: new Date().toISOString()
                        },
                        {
                            id: '2',
                            username: 'customer',
                            password: '123456',
                            role: 'customer',
                            balance: 100,
                            createdAt: new Date().toISOString()
                        }
                    ];
                    localStorage.setItem('users', JSON.stringify(testUsers));
                    console.log('✅ 本地测试用户创建成功');
                }
            } else {
                // 云端模式：通过数据库创建
                const users = await this.getUsers();
                if (users.length === 0) {
                    // 创建示例用户
                    await window.db.register('chef', '123456', 'chef');
                    await window.db.register('customer', '123456', 'customer');
                }
            }
        } catch (error) {
            console.error('初始化示例数据失败:', error);
        }
    }
};

// 用户认证模块 - 云端适配
const AuthModule = {
    currentUser: null,
    sessionId: null,
    
    // 登录功能 - 云端适配
    login: async function(username, password, role) {
        try {
            console.log('🔍 开始验证登录:', { username, role });
            
            const result = await window.db.login(username, password, role);
            console.log('📄 数据库登录结果:', result);
            
            if (result.success) {
                console.log('✅ 数据库验证成功');
                this.currentUser = result.user;
                this.sessionId = AppData.generateId();
                
                // 存储会话信息
                const sessionInfo = {
                    user: result.user,
                    sessionId: this.sessionId,
                    loginTime: new Date().toISOString(),
                    deviceInfo: navigator.userAgent
                };
                
                if (window.db.isLocal) {
                    const sessionKey = `${AppData.STORAGE_KEYS.CURRENT_USER}_${this.sessionId}`;
                    localStorage.setItem(sessionKey, JSON.stringify(sessionInfo));
                } else {
                    sessionStorage.setItem('currentSession', JSON.stringify(sessionInfo));
                }
                
                // 记录登录时间
                localStorage.setItem(AppData.STORAGE_KEYS.LAST_LOGIN_TIME, new Date().toISOString());
                
                console.log('🎉 登录成功，用户:', result.user.username);
                return true;
            } else {
                console.error('❌ 登录失败:', result.error);
                return false;
            }
        } catch (error) {
            console.error('🚫 登录过程中出现错误:', error);
            return false;
        }
    },
    
    // 获取用户的所有会话
    getUserSessions: function(userId) {
        try {
            if (window.db.isLocal) {
                const allSessions = localStorage.getItem(AppData.STORAGE_KEYS.USER_SESSIONS);
                const sessions = allSessions ? JSON.parse(allSessions) : {};
                return sessions[userId] || [];
            } else {
                // 云端版本可以从数据库获取会话信息
                return [];
            }
        } catch (error) {
            console.error('获取用户会话失败:', error);
            return [];
        }
    },
    
    // 保存用户的会话
    saveUserSessions: function(userId, sessions) {
        try {
            if (window.db.isLocal) {
                const allSessions = localStorage.getItem(AppData.STORAGE_KEYS.USER_SESSIONS);
                const allSessionsObj = allSessions ? JSON.parse(allSessions) : {};
                allSessionsObj[userId] = sessions;
                localStorage.setItem(AppData.STORAGE_KEYS.USER_SESSIONS, JSON.stringify(allSessionsObj));
            }
            // 云端版本可以将会话信息存储到数据库
        } catch (error) {
            console.error('保存用户会话失败:', error);
        }
    },
    
    // 注册功能 - 云端适配
    register: async function(username, password, role) {
        try {
            const result = await window.db.register(username, password, role);
            
            if (result.success) {
                return { success: true, message: '注册成功' };
            } else {
                return { success: false, message: result.error || '注册失败' };
            }
        } catch (error) {
            console.error('注册失败:', error);
            return { success: false, message: '注册过程中出现错误，请重试' };
        }
    },
    
    // 退出登录 - 云端适配
    logout: async function() {
        try {
            await window.db.logout();
            
            if (this.currentUser && this.sessionId) {
                if (window.db.isLocal) {
                    const sessionKey = `${AppData.STORAGE_KEYS.CURRENT_USER}_${this.sessionId}`;
                    localStorage.removeItem(sessionKey);
                } else {
                    sessionStorage.removeItem('currentSession');
                }
            }
            
            this.currentUser = null;
            this.sessionId = null;
            
            return true;
        } catch (error) {
            console.error('退出登录失败:', error);
            return false;
        }
    },
    
    // 获取当前用户 - 云端适配
    getCurrentUser: function() {
        return window.db.getCurrentUser();
    },
    
    // 更新活动时间
    updateActivityTime: function() {
        localStorage.setItem(AppData.STORAGE_KEYS.LAST_ACTIVITY_TIME, new Date().toISOString());
    },
    
    // 记住用户登录信息
    rememberUser: function(username, password, role) {
        if (window.db.isLocal) {
            const rememberedUser = {
                username: username,
                password: password,
                role: role,
                timestamp: new Date().toISOString()
            };
            localStorage.setItem(AppData.STORAGE_KEYS.REMEMBERED_USER, JSON.stringify(rememberedUser));
        }
        // 云端版本可以考虑更安全的记住登录方式
    },
    
    // 获取记住的用户信息
    getRememberedUser: function() {
        try {
            if (window.db.isLocal) {
                const remembered = localStorage.getItem(AppData.STORAGE_KEYS.REMEMBERED_USER);
                return remembered ? JSON.parse(remembered) : null;
            }
            return null;
        } catch (error) {
            console.error('获取记住的用户信息失败:', error);
            return null;
        }
    },
    
    // 清除记住的用户信息
    clearRememberedUser: function() {
        localStorage.removeItem(AppData.STORAGE_KEYS.REMEMBERED_USER);
    }
};

// 菜品管理模块 - 云端适配
const DishModule = {
    // 添加菜品
    addDish: async function(dishData) {
        try {
            const currentUser = AuthModule.getCurrentUser();
            if (!currentUser || currentUser.role !== 'chef') {
                throw new Error('只有厨师可以添加菜品');
            }
            
            const dish = {
                chef_id: currentUser.id,
                name: dishData.name,
                price: parseFloat(dishData.price),
                category: dishData.category,
                description: dishData.description,
                image_url: dishData.imageUrl || null,
                available: true
            };
            
            const result = await window.db.addDish(dish);
            
            if (result.success) {
                AppData.notifyDataChange(AppData.STORAGE_KEYS.DISHES);
                return { success: true, dish: result.dish };
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('添加菜品失败:', error);
            return { success: false, error: error.message };
        }
    },
    
    // 获取菜品列表
    getDishes: async function(chefId = null) {
        try {
            return await window.db.getDishes(chefId);
        } catch (error) {
            console.error('获取菜品列表失败:', error);
            return [];
        }
    },
    
    // 更新菜品
    updateDish: async function(dishId, updates) {
        try {
            const result = await window.db.updateDish(dishId, updates);
            
            if (result.success) {
                AppData.notifyDataChange(AppData.STORAGE_KEYS.DISHES);
                return { success: true, dish: result.dish };
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('更新菜品失败:', error);
            return { success: false, error: error.message };
        }
    },
    
    // 删除菜品
    deleteDish: async function(dishId) {
        try {
            const result = await window.db.deleteDish(dishId);
            
            if (result.success) {
                AppData.notifyDataChange(AppData.STORAGE_KEYS.DISHES);
                return { success: true };
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('删除菜品失败:', error);
            return { success: false, error: error.message };
        }
    },
    
    // 切换菜品可用性
    toggleDishAvailability: async function(dishId) {
        try {
            const dishes = await this.getDishes();
            const dish = dishes.find(d => d.id === dishId);
            
            if (!dish) {
                throw new Error('菜品不存在');
            }
            
            const newAvailability = !dish.available;
            return await this.updateDish(dishId, { available: newAvailability });
        } catch (error) {
            console.error('切换菜品可用性失败:', error);
            return { success: false, error: error.message };
        }
    }
};

// 订单管理模块 - 云端适配
const OrderModule = {
    // 创建订单
    createOrder: async function(dishId, quantity = 1) {
        try {
            const currentUser = AuthModule.getCurrentUser();
            if (!currentUser || currentUser.role !== 'customer') {
                throw new Error('只有顾客可以下单');
            }
            
            // 获取菜品信息
            const dishes = await DishModule.getDishes();
            const dish = dishes.find(d => d.id === dishId);
            
            if (!dish) {
                throw new Error('菜品不存在');
            }
            
            if (!dish.available) {
                throw new Error('菜品暂时不可用');
            }
            
            const totalPrice = dish.price * quantity;
            
            // 检查余额
            if (currentUser.balance < totalPrice) {
                throw new Error('余额不足');
            }
            
            // 创建订单
            const order = {
                customer_id: currentUser.id,
                dish_id: dishId,
                quantity: quantity,
                total_price: totalPrice
            };
            
            const result = await window.db.createOrder(order);
            
            if (result.success) {
                // 扣除用户余额
                const newBalance = currentUser.balance - totalPrice;
                await window.db.updateUserBalance(currentUser.id, newBalance);
                
                AppData.notifyDataChange(AppData.STORAGE_KEYS.TRANSACTIONS);
                return { success: true, order: result.order };
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('创建订单失败:', error);
            return { success: false, error: error.message };
        }
    },
    
    // 获取订单列表
    getOrders: async function(userId = null, role = null) {
        try {
            return await window.db.getOrders(userId, role);
        } catch (error) {
            console.error('获取订单列表失败:', error);
            return [];
        }
    }
};

// 虚拟币管理模块 - 云端适配
const CoinModule = {
    // 发放虚拟币
    issueCoins: async function(targetUserId, amount) {
        try {
            const currentUser = AuthModule.getCurrentUser();
            if (!currentUser || currentUser.role !== 'chef') {
                throw new Error('只有厨师可以发放虚拟币');
            }
            
            // 获取目标用户
            const users = await AppData.getUsers();
            const targetUser = users.find(u => u.id === targetUserId || u.username === targetUserId);
            
            if (!targetUser) {
                throw new Error('目标用户不存在');
            }
            
            // 更新余额
            const newBalance = targetUser.balance + amount;
            const result = await window.db.updateUserBalance(targetUser.id, newBalance);
            
            if (result.success) {
                AppData.notifyDataChange(AppData.STORAGE_KEYS.USERS);
                return { 
                    success: true, 
                    message: `成功为用户 ${targetUser.username} 发放 ${amount} 虚拟币`,
                    newBalance: newBalance
                };
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('发放虚拟币失败:', error);
            return { success: false, error: error.message };
        }
    },
    
    // 获取用户余额
    getUserBalance: function(user) {
        return user ? user.balance : 0;
    }
};

// 初始化应用 - 云端适配
async function initializeApp() {
    try {
        // 等待数据库初始化
        if (window.db) {
            // 初始化示例数据
            await AppData.initSampleData();
            
            // 设置事件监听器
            setupEventListeners();
            
            // 设置数据同步监听
            setupDataSyncListeners();
            
            // 检查是否有记住的用户信息
            const rememberedUser = AuthModule.getRememberedUser();
            if (rememberedUser) {
                // 自动填充登录表单
                const usernameInput = document.getElementById('login-username');
                const passwordInput = document.getElementById('login-password');
                const roleSelect = document.getElementById('login-role');
                const rememberCheckbox = document.getElementById('remember-me');
                
                if (usernameInput) usernameInput.value = rememberedUser.username;
                if (passwordInput) passwordInput.value = rememberedUser.password;
                if (roleSelect) roleSelect.value = rememberedUser.role;
                if (rememberCheckbox) rememberCheckbox.checked = true;
            }
            
            console.log('应用初始化完成，数据库模式:', window.db.isLocal ? '本地' : '云端');
        }
    } catch (error) {
        console.error('应用初始化失败:', error);
        showError('应用初始化失败，请刷新页面重试');
    }
}

// 导出模块供外部使用
window.AppData = AppData;
window.AuthModule = AuthModule;
window.DishModule = DishModule;
window.OrderModule = OrderModule;
window.CoinModule = CoinModule;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', initializeApp);

// 添加事件监听器
function setupEventListeners() {
    // 登录按钮
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', handleLogin);
    }
    
    // 注册按钮
    const registerBtn = document.getElementById('register-btn');
    if (registerBtn) {
        registerBtn.addEventListener('click', handleRegister);
    }
    
    // 切换到注册
    const switchToRegister = document.getElementById('switch-to-register');
    if (switchToRegister) {
        switchToRegister.addEventListener('click', () => {
            document.getElementById('login-form').classList.add('hidden');
            document.getElementById('register-form').classList.remove('hidden');
        });
    }
    
    // 切换到登录
    const switchToLogin = document.getElementById('switch-to-login');
    if (switchToLogin) {
        switchToLogin.addEventListener('click', () => {
            document.getElementById('register-form').classList.add('hidden');
            document.getElementById('login-form').classList.remove('hidden');
        });
    }
    
    // 退出登录按钮
    const chefLogout = document.getElementById('chef-logout');
    const customerLogout = document.getElementById('customer-logout');
    if (chefLogout) chefLogout.addEventListener('click', handleLogout);
    if (customerLogout) customerLogout.addEventListener('click', handleLogout);
    
    // 标签页切换
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabName = e.target.getAttribute('data-tab');
            switchTab(tabName);
        });
    });
    
    // 添加菜品
    const addDishBtn = document.getElementById('add-dish-btn');
    if (addDishBtn) {
        addDishBtn.addEventListener('click', handleAddDish);
    }
    
    // 发放虚拟币
    const issueCoinsBtn = document.getElementById('issue-coins-btn');
    if (issueCoinsBtn) {
        issueCoinsBtn.addEventListener('click', handleIssueCoins);
    }
}

// 处理登录
async function handleLogin() {
    console.log('🗑️ 开始处理登录...');
    
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    const role = document.getElementById('login-role').value;
    const rememberMe = document.getElementById('remember-me').checked;
    
    console.log('📝 登录信息:', { username, role, rememberMe });
    
    if (!username || !password) {
        console.log('❌ 缺少用户名或密码');
        showError('请输入用户名和密码');
        return;
    }
    
    // 检查数据库连接
    if (!window.db) {
        console.error('❌ 数据库连接未初始化');
        showError('数据库连接错误，请刷新页面重试');
        return;
    }
    
    console.log('📊 数据库模式:', window.db.isLocal ? '本地' : '云端');
    
    try {
        const success = await AuthModule.login(username, password, role);
        console.log('📄 登录结果:', success);
        
        if (success) {
            console.log('✅ 登录成功');
            if (rememberMe) {
                AuthModule.rememberUser(username, password, role);
            }
            showUserDashboard(role);
            clearError();
        } else {
            console.log('❌ 登录失败');
            showError('登录失败，请检查用户名、密码和角色');
        }
    } catch (error) {
        console.error('🚫 登录过程异常:', error);
        showError('登录过程中出现错误：' + error.message);
    }
}

// 处理注册
async function handleRegister() {
    const username = document.getElementById('register-username').value;
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;
    const role = document.getElementById('register-role').value;
    
    if (!username || !password || !confirmPassword) {
        showError('请填写所有字段');
        return;
    }
    
    if (password !== confirmPassword) {
        showError('两次输入的密码不一致');
        return;
    }
    
    const result = await AuthModule.register(username, password, role);
    if (result.success) {
        showMessage('注册成功！请登录', 'success');
        // 切换到登录表单
        document.getElementById('register-form').classList.add('hidden');
        document.getElementById('login-form').classList.remove('hidden');
    } else {
        showError(result.message);
    }
}

// 处理退出登录
async function handleLogout() {
    await AuthModule.logout();
    // 显示登录页面
    document.getElementById('login-container').classList.remove('hidden');
    document.getElementById('chef-container').classList.add('hidden');
    document.getElementById('customer-container').classList.add('hidden');
    
    // 清空表单
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    clearError();
}

// 显示用户仪表板
function showUserDashboard(role) {
    document.getElementById('login-container').classList.add('hidden');
    
    if (role === 'chef') {
        document.getElementById('chef-container').classList.remove('hidden');
        loadChefData();
    } else {
        document.getElementById('customer-container').classList.remove('hidden');
        loadCustomerData();
    }
}

// 加载厨师数据
async function loadChefData() {
    const currentUser = AuthModule.getCurrentUser();
    if (currentUser) {
        document.getElementById('chef-name').textContent = currentUser.username;
        document.getElementById('chef-balance').textContent = `余额: ${currentUser.balance} 虚拟币`;
        
        // 加载菜品
        await loadDishes();
    }
}

// 加载顾客数据
async function loadCustomerData() {
    const currentUser = AuthModule.getCurrentUser();
    if (currentUser) {
        document.getElementById('customer-name').textContent = currentUser.username;
        document.getElementById('customer-balance').textContent = `余额: ${currentUser.balance} 虚拟币`;
        
        // 加载所有菜品
        await loadAllDishes();
    }
}

// 加载菜品
async function loadDishes() {
    const currentUser = AuthModule.getCurrentUser();
    const dishes = await DishModule.getDishes(currentUser.id);
    
    const container = document.getElementById('dishes-container');
    container.innerHTML = '';
    
    dishes.forEach(dish => {
        const dishElement = createDishElement(dish, true); // true表示是厨师视图
        container.appendChild(dishElement);
    });
}

// 加载所有菜品（顾客视图）
async function loadAllDishes() {
    const dishes = await DishModule.getDishes();
    
    const container = document.querySelector('.dishes-grid');
    container.innerHTML = '';
    
    dishes.filter(dish => dish.available).forEach(dish => {
        const dishElement = createDishElement(dish, false); // false表示是顾客视图
        container.appendChild(dishElement);
    });
}

// 创建菜品元素
function createDishElement(dish, isChefView) {
    const dishDiv = document.createElement('div');
    dishDiv.className = 'dish-card';
    dishDiv.innerHTML = `
        <div class="dish-info">
            <div class="dish-name">${dish.name}</div>
            <div class="dish-price">${dish.price}</div>
            <div class="dish-category">${dish.category}</div>
            <div class="dish-description">${dish.description || ''}</div>
            <div class="dish-status ${dish.available ? 'available' : 'unavailable'}">
                ${dish.available ? '有货' : '无货'}
            </div>
            <div class="dish-actions">
                ${isChefView ? 
                    `<button class="btn secondary" onclick="toggleDishAvailability('${dish.id}')">切换状态</button>
                     <button class="btn danger" onclick="deleteDish('${dish.id}')">删除</button>` :
                    `<button class="btn primary" onclick="purchaseDish('${dish.id}')">购买</button>`
                }
            </div>
        </div>
    `;
    return dishDiv;
}

// 处理添加菜品
async function handleAddDish() {
    const name = document.getElementById('dish-name').value;
    const price = document.getElementById('dish-price').value;
    const category = document.getElementById('dish-category').value;
    const description = document.getElementById('dish-description').value;
    
    if (!name || !price) {
        showError('请填写菜品名称和价格');
        return;
    }
    
    const dishData = {
        name: name,
        price: price,
        category: category,
        description: description
    };
    
    const result = await DishModule.addDish(dishData);
    if (result.success) {
        showMessage('菜品添加成功！', 'success');
        // 清空表单
        document.getElementById('dish-name').value = '';
        document.getElementById('dish-price').value = '';
        document.getElementById('dish-description').value = '';
        // 重新加载菜品列表
        await loadDishes();
    } else {
        showError(result.error);
    }
}

// 处理发放虚拟币
async function handleIssueCoins() {
    const customerId = document.getElementById('customer-id').value;
    const amount = parseFloat(document.getElementById('coin-amount').value);
    
    if (!customerId || !amount || amount <= 0) {
        showError('请输入有效的顾客ID和金额');
        return;
    }
    
    const result = await CoinModule.issueCoins(customerId, amount);
    if (result.success) {
        showMessage(result.message, 'success');
        document.getElementById('customer-id').value = '';
        document.getElementById('coin-amount').value = '';
    } else {
        showError(result.error);
    }
}

// 切换标签页
function switchTab(tabName) {
    // 隐藏所有标签内容
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.add('hidden');
    });
    
    // 移除所有标签按钮的激活状态
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // 显示选中的标签内容
    const selectedTab = document.getElementById(`${tabName}-tab`);
    if (selectedTab) {
        selectedTab.classList.remove('hidden');
    }
    
    // 激活选中的标签按钮
    const selectedBtn = document.querySelector(`[data-tab="${tabName}"]`);
    if (selectedBtn) {
        selectedBtn.classList.add('active');
    }
}

// 显示错误信息
function showError(message) {
    const errorDiv = document.getElementById('auth-error');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
    }
}

// 清除错误信息
function clearError() {
    const errorDiv = document.getElementById('auth-error');
    if (errorDiv) {
        errorDiv.textContent = '';
        errorDiv.style.display = 'none';
    }
}

// 显示消息
function showMessage(message, type = 'info') {
    // 可以创建一个临时的消息显示
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    const container = document.querySelector('.container:not(.hidden)');
    if (container) {
        container.appendChild(messageDiv);
        setTimeout(() => {
            messageDiv.remove();
        }, 3000);
    }
}

// 全局函数供HTML调用
window.toggleDishAvailability = async function(dishId) {
    const result = await DishModule.toggleDishAvailability(dishId);
    if (result.success) {
        await loadDishes();
    }
};

window.deleteDish = async function(dishId) {
    if (confirm('确定要删除这个菜品吗？')) {
        const result = await DishModule.deleteDish(dishId);
        if (result.success) {
            await loadDishes();
        }
    }
};

window.purchaseDish = async function(dishId) {
    const result = await OrderModule.createOrder(dishId, 1);
    if (result.success) {
        showMessage('购买成功！', 'success');
        await loadCustomerData(); // 刷新余额
    } else {
        showError(result.error);
    }
};

// 设置数据同步监听器
function setupDataSyncListeners() {
    // 监听数据同步事件
    window.addEventListener('dataSynced', async function(event) {
        console.log('🔄 数据同步完成:', event.detail);
        
        // 如果用户已登录，刷新当前页面数据
        const currentUser = AuthModule.getCurrentUser();
        if (currentUser) {
            if (currentUser.role === 'chef') {
                await refreshChefData();
            } else if (currentUser.role === 'customer') {
                await refreshCustomerData();
            }
        }
    });
    
    // 监听数据变更事件
    window.addEventListener('dataChanged', async function(event) {
        console.log('📊 数据变更:', event.detail.key);
        
        // 根据变更的数据类型刷新相应的界面
        const currentUser = AuthModule.getCurrentUser();
        if (!currentUser) return;
        
        switch (event.detail.key) {
            case AppData.STORAGE_KEYS.DISHES:
                if (currentUser.role === 'chef') {
                    await loadDishes();
                } else {
                    await loadAllDishes();
                }
                break;
            case AppData.STORAGE_KEYS.TRANSACTIONS:
                // 刷新订单数据
                break;
            case AppData.STORAGE_KEYS.USERS:
                // 刷新用户信息
                await refreshUserBalance();
                break;
        }
    });
}

// 刷新厨师数据
async function refreshChefData() {
    try {
        await loadChefData();
        console.log('✅ 厨师数据已刷新');
    } catch (error) {
        console.error('❌ 刷新厨师数据失败:', error);
    }
}

// 刷新顧客数据
async function refreshCustomerData() {
    try {
        await loadCustomerData();
        console.log('✅ 顧客数据已刷新');
    } catch (error) {
        console.error('❌ 刷新顧客数据失败:', error);
    }
}

// 刷新用户余额
async function refreshUserBalance() {
    try {
        const currentUser = AuthModule.getCurrentUser();
        if (!currentUser) return;
        
        // 重新获取用户信息
        const users = await AppData.getUsers();
        const updatedUser = users.find(u => u.id === currentUser.id);
        
        if (updatedUser) {
            // 更新会话中的用户信息
            AuthModule.currentUser = updatedUser;
            
            if (window.db.isLocal) {
                const sessionKey = Object.keys(localStorage).find(key => 
                    key.startsWith(AppData.STORAGE_KEYS.CURRENT_USER + '_')
                );
                if (sessionKey) {
                    const sessionData = JSON.parse(localStorage.getItem(sessionKey));
                    sessionData.user = updatedUser;
                    localStorage.setItem(sessionKey, JSON.stringify(sessionData));
                }
            } else {
                const sessionData = JSON.parse(sessionStorage.getItem('currentSession') || '{}');
                if (sessionData.user) {
                    sessionData.user = updatedUser;
                    sessionStorage.setItem('currentSession', JSON.stringify(sessionData));
                }
            }
            
            // 更新界面显示
            if (currentUser.role === 'chef') {
                document.getElementById('chef-balance').textContent = `余额: ${updatedUser.balance} 虚拟币`;
            } else {
                document.getElementById('customer-balance').textContent = `余额: ${updatedUser.balance} 虚拟币`;
            }
            
            console.log('✅ 用户余额已更新:', updatedUser.balance);
        }
    } catch (error) {
        console.error('❌ 刷新用户余额失败:', error);
    }
}