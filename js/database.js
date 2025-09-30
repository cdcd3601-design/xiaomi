// 数据库操作类
class Database {
    constructor() {
        this.isLocal = CONFIG.IS_LOCAL;
        this.initSupabase();
    }

    // 初始化 Supabase 客户端
    initSupabase() {
        if (!this.isLocal && window.supabase) {
            this.supabase = window.supabase.createClient(
                CONFIG.SUPABASE_URL,
                CONFIG.SUPABASE_ANON_KEY
            );
        }
    }

    // 用户认证相关
    async register(username, password, role) {
        if (this.isLocal) {
            return this.localRegister(username, password, role);
        } else {
            return this.cloudRegister(username, password, role);
        }
    }

    async login(username, password, role) {
        if (this.isLocal) {
            return this.localLogin(username, password, role);
        } else {
            return this.cloudLogin(username, password, role);
        }
    }

    async logout() {
        if (this.isLocal) {
            localStorage.removeItem('currentUser');
            return { success: true };
        } else {
            const { error } = await this.supabase.auth.signOut();
            return { success: !error, error };
        }
    }

    // 本地存储方法（兼容现有功能）
    localRegister(username, password, role) {
        try {
            console.log('🔍 本地注册:', { username, role });
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            console.log('📊 当前用户列表长度:', users.length);
            
            if (users.find(u => u.username === username)) {
                console.log('❌ 用户名已存在:', username);
                return { success: false, error: '用户名已存在' };
            }

            const newUser = {
                id: Date.now().toString(),
                username,
                password,
                role,
                balance: role === 'customer' ? 100 : 0,
                createdAt: new Date().toISOString()
            };

            users.push(newUser);
            localStorage.setItem('users', JSON.stringify(users));
            
            console.log('✅ 本地注册成功:', newUser.username);
            console.log('📊 更新后用户列表长度:', users.length);
            
            return { success: true, user: newUser };
        } catch (error) {
            console.error('本地注册异常:', error);
            return { success: false, error: error.message };
        }
    }

    localLogin(username, password, role) {
        try {
            console.log('🔍 本地登录验证:', { username, role });
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            console.log('📊 当前用户列表:', users);
            
            const user = users.find(u => 
                u.username === username && 
                u.password === password && 
                u.role === role
            );
            
            if (user) {
                console.log('✅ 本地登录成功:', user.username);
                localStorage.setItem('currentUser', JSON.stringify(user));
                return { success: true, user };
            } else {
                console.log('❌ 本地登录失败: 用户名、密码或角色不匹配');
                // 显示更详细的错误信息
                const userExists = users.find(u => u.username === username);
                if (!userExists) {
                    return { success: false, error: '用户不存在' };
                }
                const passwordMatch = users.find(u => u.username === username && u.password === password);
                if (!passwordMatch) {
                    return { success: false, error: '密码错误' };
                }
                return { success: false, error: '角色不匹配' };
            }
        } catch (error) {
            console.error('本地登录异常:', error);
            return { success: false, error: error.message };
        }
    }

    // 云端存储方法
    async cloudRegister(username, password, role) {
        try {
            // 检查用户名是否已存在
            const { data: existingUsers } = await this.supabase
                .from('users')
                .select('username')
                .eq('username', username);

            if (existingUsers && existingUsers.length > 0) {
                return { success: false, error: '用户名已存在' };
            }

            // 创建新用户，使用简单的Base64编码
            const { data, error } = await this.supabase
                .from('users')
                .insert([{
                    username,
                    password_hash: btoa(password), // 保持与login一致的编码方式
                    role,
                    balance: role === 'customer' ? 100 : 0
                }])
                .select()
                .single();

            if (error) {
                console.error('注册时数据库错误:', error);
                return { success: false, error: error.message };
            }

            console.log('注册成功:', data);
            return { success: true, user: data };
        } catch (error) {
            console.error('注册异常:', error);
            return { success: false, error: error.message };
        }
    }

    async cloudLogin(username, password, role) {
        try {
            // 查询用户，不使用single()避免当用户不存在时抛出错误
            const { data: users, error } = await this.supabase
                .from('users')
                .select('*')
                .eq('username', username)
                .eq('role', role);

            if (error) {
                console.error('查询用户时出错:', error);
                return { success: false, error: '查询用户失败: ' + error.message };
            }

            if (!users || users.length === 0) {
                return { success: false, error: '用户不存在或角色不匹配' };
            }

            const user = users[0]; // 取第一个匹配的用户

            // 验证密码
            try {
                const storedPassword = atob(user.password_hash);
                if (storedPassword !== password) {
                    return { success: false, error: '密码错误' };
                }
            } catch (decodeError) {
                console.error('密码解码失败:', decodeError);
                return { success: false, error: '密码验证失败' };
            }

            // 保存用户信息到本地会话
            sessionStorage.setItem('currentUser', JSON.stringify(user));
            console.log('云端登录成功:', user.username);
            return { success: true, user: user };
        } catch (error) {
            console.error('云端登录异常:', error);
            return { success: false, error: '登录过程中出现异常: ' + error.message };
        }
    }

    // 菜品相关方法
    async getDishes(chefId = null) {
        if (this.isLocal) {
            const dishes = JSON.parse(localStorage.getItem('dishes') || '[]');
            return chefId ? dishes.filter(d => d.chefId === chefId) : dishes;
        } else {
            const query = this.supabase.from('dishes').select('*');
            if (chefId) query.eq('chef_id', chefId);
            
            const { data, error } = await query;
            if (error) throw error;
            return data || [];
        }
    }

    async addDish(dish) {
        if (this.isLocal) {
            const dishes = JSON.parse(localStorage.getItem('dishes') || '[]');
            const newDish = {
                ...dish,
                id: Date.now().toString(),
                createdAt: new Date().toISOString()
            };
            dishes.push(newDish);
            localStorage.setItem('dishes', JSON.stringify(dishes));
            return { success: true, dish: newDish };
        } else {
            const { data, error } = await this.supabase
                .from('dishes')
                .insert([dish])
                .select()
                .single();

            if (error) return { success: false, error: error.message };
            return { success: true, dish: data };
        }
    }

    async updateDish(dishId, updates) {
        if (this.isLocal) {
            const dishes = JSON.parse(localStorage.getItem('dishes') || '[]');
            const index = dishes.findIndex(d => d.id === dishId);
            if (index !== -1) {
                dishes[index] = { ...dishes[index], ...updates };
                localStorage.setItem('dishes', JSON.stringify(dishes));
                return { success: true, dish: dishes[index] };
            }
            return { success: false, error: '菜品不存在' };
        } else {
            const { data, error } = await this.supabase
                .from('dishes')
                .update(updates)
                .eq('id', dishId)
                .select()
                .single();

            if (error) return { success: false, error: error.message };
            return { success: true, dish: data };
        }
    }

    async deleteDish(dishId) {
        if (this.isLocal) {
            const dishes = JSON.parse(localStorage.getItem('dishes') || '[]');
            const filteredDishes = dishes.filter(d => d.id !== dishId);
            localStorage.setItem('dishes', JSON.stringify(filteredDishes));
            return { success: true };
        } else {
            const { error } = await this.supabase
                .from('dishes')
                .delete()
                .eq('id', dishId);

            return { success: !error, error };
        }
    }

    // 订单相关方法
    async createOrder(order) {
        if (this.isLocal) {
            const orders = JSON.parse(localStorage.getItem('orders') || '[]');
            const newOrder = {
                ...order,
                id: Date.now().toString(),
                status: 'pending',
                createdAt: new Date().toISOString()
            };
            orders.push(newOrder);
            localStorage.setItem('orders', JSON.stringify(orders));
            return { success: true, order: newOrder };
        } else {
            const { data, error } = await this.supabase
                .from('orders')
                .insert([{
                    ...order,
                    status: 'pending'
                }])
                .select()
                .single();

            if (error) return { success: false, error: error.message };
            return { success: true, order: data };
        }
    }

    async getOrders(userId = null, role = null) {
        if (this.isLocal) {
            const orders = JSON.parse(localStorage.getItem('orders') || '[]');
            if (!userId) return orders;
            
            if (role === 'customer') {
                return orders.filter(o => o.customerId === userId);
            } else if (role === 'chef') {
                // 获取厨师的菜品订单
                const dishes = JSON.parse(localStorage.getItem('dishes') || '[]');
                const chefDishIds = dishes.filter(d => d.chefId === userId).map(d => d.id);
                return orders.filter(o => chefDishIds.includes(o.dishId));
            }
            return orders;
        } else {
            let query = this.supabase.from('orders').select(`
                *,
                dishes (name, price),
                users!customer_id (username)
            `);

            if (userId && role === 'customer') {
                query = query.eq('customer_id', userId);
            } else if (userId && role === 'chef') {
                query = query.eq('dishes.chef_id', userId);
            }

            const { data, error } = await query;
            if (error) throw error;
            return data || [];
        }
    }

    // 获取当前用户
    getCurrentUser() {
        if (this.isLocal) {
            return JSON.parse(localStorage.getItem('currentUser') || 'null');
        } else {
            return JSON.parse(sessionStorage.getItem('currentUser') || 'null');
        }
    }

    // 更新用户余额
    async updateUserBalance(userId, newBalance) {
        if (this.isLocal) {
            const users = JSON.parse(localStorage.getItem('users') || '[]');
            const userIndex = users.findIndex(u => u.id === userId);
            if (userIndex !== -1) {
                users[userIndex].balance = newBalance;
                localStorage.setItem('users', JSON.stringify(users));
                
                // 更新当前用户会话
                const currentUser = this.getCurrentUser();
                if (currentUser && currentUser.id === userId) {
                    currentUser.balance = newBalance;
                    localStorage.setItem('currentUser', JSON.stringify(currentUser));
                }
                return { success: true };
            }
            return { success: false, error: '用户不存在' };
        } else {
            const { error } = await this.supabase
                .from('users')
                .update({ balance: newBalance })
                .eq('id', userId);

            if (!error) {
                // 更新会话中的用户信息
                const currentUser = this.getCurrentUser();
                if (currentUser && currentUser.id === userId) {
                    currentUser.balance = newBalance;
                    sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
                }
            }

            return { success: !error, error };
        }
    }
}

// 创建全局数据库实例
window.db = new Database();