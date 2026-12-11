document.addEventListener('DOMContentLoaded', function () {

    // هل المستخدم مفعّل تقليل الحركة؟
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ======ظل النافبار :: start======
    // لما ننزل بالسكرول بيطلع خط وظل تحت النافبار
    var header = document.getElementById('siteHeader');
    function onScroll() {
        header.classList.toggle('scrolled', window.scrollY > 10);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    // ======ظل النافبار :: end======

    // ======النافبار :: start======
    // تلوين الرابط الحالي وإغلاق القائمة بالموبايل بعد الضغط
    var links = document.querySelectorAll('nav .container .collapse ul li a');
    var menu = document.getElementById('navbarSupportedContent');

    links.forEach(function (link) {
        link.addEventListener('click', function () {
            links.forEach(function (l) {
                l.classList.remove('active');
                l.removeAttribute('aria-current');
            });
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');

            if (menu.classList.contains('show')) {
                bootstrap.Collapse.getOrCreateInstance(menu).hide();
            }
        });
    });
    // ======النافبار :: end======

    // ======السلة (مشتركة لكل الصفحات) :: start======
    // السلة محفوظة بالمتصفح (localStorage)، فبتضل موجودة لو سكرنا الصفحة
    function getCart() {
        try { return JSON.parse(localStorage.getItem('ambera-cart')) || []; } catch (e) { return []; }
    }
    function saveCart(cart) {
        try { localStorage.setItem('ambera-cart', JSON.stringify(cart)); } catch (e) {}
    }
    function cartTotalCount() {
        return getCart().reduce(function (sum, item) { return sum + item.qty; }, 0);
    }
    // تحديث عداد السلة بالنافبار
    var counts = document.querySelectorAll('.cart .count');
    function updateCount(animate) {
        var total = cartTotalCount();
        counts.forEach(function (c) {
            c.textContent = total;
            c.classList.toggle('empty', total === 0);
            if (animate) {
                c.classList.remove('pop');
                void c.offsetWidth;
                c.classList.add('pop');
            }
        });
    }
    updateCount(false);

    function addToCart(id, size, qty) {
        var cart = getCart();
        var found = cart.filter(function (item) { return item.id === id && item.size === size; })[0];
        if (found) {
            found.qty += qty;
        } else {
            cart.push({ id: id, size: size, qty: qty });
        }
        saveCart(cart);
    }

    // أيقونة السلة اللي ظاهرة (الموبايل أو الكمبيوتر)
    function visibleCart() {
        var all = document.querySelectorAll('.cart');
        for (var i = 0; i < all.length; i++) {
            if (all[i].offsetParent !== null) return all[i];
        }
        return all[0];
    }

    // الزجاجة بتطير من الكرت لأيقونة السلة
    function flyToCart(img, done) {
        if (reduceMotion || !img) { done(); return; }
        var from = img.getBoundingClientRect();
        var to = visibleCart().getBoundingClientRect();
        var fly = img.cloneNode();
        fly.className = 'fly';
        fly.style.left = from.left + 'px';
        fly.style.top = from.top + 'px';
        fly.style.width = from.width + 'px';
        document.body.appendChild(fly);
        requestAnimationFrame(function () {
            var dx = to.left + to.width / 2 - (from.left + from.width / 2);
            var dy = to.top + to.height / 2 - (from.top + from.height / 2);
            fly.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(0.1) rotate(25deg)';
            fly.style.opacity = '0.3';
        });
        setTimeout(function () {
            fly.remove();
            done();
        }, 800);
    }

    // زر الإضافة بيصير علامة صح لثانية
    function markAdded(btn) {
        btn.classList.add('added');
        btn.querySelector('i').className = 'fa-solid fa-check';
        setTimeout(function () {
            btn.classList.remove('added');
            btn.querySelector('i').className = 'fa-solid fa-plus';
        }, 1400);
    }

    // المفضلة محفوظة كمان
    function getWishlist() {
        try { return JSON.parse(localStorage.getItem('ambera-wishlist')) || []; } catch (e) { return []; }
    }
    function toggleWish(id) {
        var list = getWishlist();
        var i = list.indexOf(id);
        if (i > -1) { list.splice(i, 1); } else { list.push(id); }
        try { localStorage.setItem('ambera-wishlist', JSON.stringify(list)); } catch (e) {}
        updateWishCount(true);
        return i === -1;
    }
    // عداد المفضلة بالنافبار
    var wishCounts = document.querySelectorAll('.wish .count');
    function updateWishCount(animate) {
        var total = getWishlist().length;
        wishCounts.forEach(function (c) {
            c.textContent = total;
            c.classList.toggle('empty', total === 0);
            if (animate) {
                c.classList.remove('pop');
                void c.offsetWidth;
                c.classList.add('pop');
            }
        });
    }
    updateWishCount(false);

    // ---------- أكواد الخصم وحساب المجموع (للسلة والدفع) ----------
    var discountCodes = {
        AMBERA10: { type: 'percent', value: 10, label: '10% off' },
        WELCOME15: { type: 'fixed', value: 15, label: '$15 off' }
    };
    function savedCode() {
        try { return localStorage.getItem('ambera-discount'); } catch (e) { return null; }
    }
    function calcTotals(code, method) {
        var subtotal = getCart().reduce(function (sum, item) {
            var p = findProduct(item.id);
            return p ? sum + priceFor(p, item.size) * item.qty : sum;
        }, 0);
        var discount = 0;
        var c = discountCodes[code];
        if (c) {
            discount = c.type === 'percent' ? Math.round(subtotal * c.value / 100) : Math.min(c.value, subtotal);
        }
        var shipping;
        if (method === 'express') {
            shipping = 15;
        } else {
            shipping = subtotal === 0 || subtotal >= 80 ? 0 : 8;
        }
        return { subtotal: subtotal, discount: discount, shipping: shipping, total: subtotal - discount + shipping };
    }
    function paintHeart(btn, liked) {
        btn.classList.toggle('liked', liked);
        btn.querySelector('i').className = liked ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
        btn.setAttribute('aria-label', liked ? 'Remove from wishlist' : 'Add to wishlist');
    }
    // ======السلة (مشتركة لكل الصفحات) :: end======

    // الأرقام بتعدّ لحد ما توصل للرقم الجديد
    function countTo(el, value, prefix) {
        var start = parseInt(el.textContent.replace(/[^0-9]/g, ''), 10) || 0;
        var startTime = null;
        function step(time) {
            if (!startTime) startTime = time;
            var progress = Math.min((time - startTime) / 500, 1);
            var current = Math.round(start + (value - start) * (1 - Math.pow(1 - progress, 3)));
            el.textContent = prefix + '$' + current;
            if (progress < 1) requestAnimationFrame(step);
        }
        if (reduceMotion) { el.textContent = prefix + '$' + value; return; }
        requestAnimationFrame(step);
    }

    // ======رذاذ العطر (مشترك) :: start======
    // جزيئات صغيرة بتطلع لفوق، ورشّة بتطلع من غطا الزجاجة
    // options: x و y مكان الرشّة، و ambient يعني جزيئات هادية طول الوقت
    function makeMist(canvas, color, options) {
        var mist = { color: color, particles: [], spray: function () {} };
        if (!canvas) return mist;
        var ctx = canvas.getContext('2d');

        function resizeCanvas() {
            var ratio = window.devicePixelRatio || 1;
            canvas.width = canvas.offsetWidth * ratio;
            canvas.height = canvas.offsetHeight * ratio;
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        }
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        function addParticle(x, y, burst) {
            var angle = Math.random() * Math.PI * 2;
            var speed = burst ? 1 + Math.random() * 3.5 : 0.2 + Math.random() * 0.4;
            mist.particles.push({
                x: x,
                y: y,
                vx: burst ? Math.cos(angle) * speed : (Math.random() - 0.5) * 0.3,
                vy: burst ? Math.sin(angle) * speed - 1.5 : -speed,
                r: burst ? 1.5 + Math.random() * 3 : 1 + Math.random() * 2.2,
                life: 1,
                fade: burst ? 0.012 + Math.random() * 0.01 : 0.004 + Math.random() * 0.004
            });
        }

        mist.spray = function () {
            if (reduceMotion) return;
            var w = canvas.offsetWidth;
            for (var i = 0; i < 70; i++) {
                addParticle(w * options.x, options.y, true);
            }
        };

        function drawMist() {
            var w = canvas.offsetWidth;
            var h = canvas.offsetHeight;
            ctx.clearRect(0, 0, w, h);

            // جزيئات هادية بتطلع طول الوقت
            if (options.ambient && mist.particles.length < 60 && Math.random() < 0.3) {
                addParticle(120 + Math.random() * (w - 240), h - 80, false);
            }

            var c = mist.color;
            mist.particles = mist.particles.filter(function (p) {
                p.x += p.vx;
                p.y += p.vy;
                p.vx *= 0.985;
                p.vy *= 0.985;
                p.life -= p.fade;
                if (p.life <= 0) return false;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (p.life * 0.8) + ')';
                ctx.shadowColor = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.8)';
                ctx.shadowBlur = 8;
                ctx.fill();
                return true;
            });
            requestAnimationFrame(drawMist);
        }
        if (!reduceMotion) drawMist();
        return mist;
    }
    // ======رذاذ العطر (مشترك) :: end======

    // ======كرت المنتج (مشترك) :: start======
    function stars(rating) {
        var html = '';
        for (var i = 1; i <= 5; i++) {
            html += '<i class="fa-' + (rating >= i - 0.25 ? 'solid' : 'regular') + ' fa-star"></i>';
        }
        return html;
    }

    function cardHTML(p, i) {
        var liked = getWishlist().indexOf(p.id) > -1;
        var badge = '';
        if (p.badge) {
            badge = '<p class="s1' + (p.badge === 'Best seller' ? '' : ' sale') + '">' + p.badge + '</p>';
        }
        var old = p.old ? ' <span class="old">$' + p.old + '</span>' : '';
        var notes = p.notes.map(function (n) { return '<span>' + n + '</span>'; }).join('');
        return '' +
            '<div class="card" data-id="' + p.id + '" style="animation-delay:' + (i * 0.06) + 's">' +
                '<div class="a1">' +
                    badge +
                    '<button type="button" class="s2' + (liked ? ' liked' : '') + '" aria-label="' + (liked ? 'Remove from wishlist' : 'Add to wishlist') + '"><i class="fa-' + (liked ? 'solid' : 'regular') + ' fa-heart"></i></button>' +
                    '<a href="product.html?id=' + p.id + '"><img src="' + p.img + '" alt="' + p.name + '"></a>' +
                    '<div class="s3">' + notes + '</div>' +
                '</div>' +
                '<div class="a2">' +
                    '<p class="s1">' + familyNames[p.family] + ' · ' + (p.gender === 'unisex' ? 'Unisex' : 'For ' + p.gender) + '</p>' +
                    '<a href="product.html?id=' + p.id + '" class="s2">' + p.name + '</a>' +
                    '<div class="s3">' + stars(p.rating) + '<p>' + p.rating + ' (' + p.reviews + ')</p></div>' +
                    '<div class="s4">' +
                        '<p>$' + p.price + old + ' <span class="ml">/ 50ml</span></p>' +
                        '<button type="button" class="add" aria-label="Add ' + p.name + ' to cart"><i class="fa-solid fa-plus"></i></button>' +
                    '</div>' +
                '</div>' +
            '</div>';
    }

    // ======كرت المنتج (مشترك) :: end======

    // ======index.html :: start======
    var hero = document.querySelector('.hero');
    if (hero) {

        // ======عنوان الهيرو :: start======
        // نقسم العنوان لكلمات، وكل كلمة بتطلع بعد اللي قبلها
        var title = document.querySelector('.hero .div1 .d2');
        var delay = 0.2;
        function wrapWords(node, target) {
            node.childNodes.forEach(function (child) {
                if (child.nodeType === 3) {
                    child.textContent.split(' ').forEach(function (word) {
                        if (!word) return;
                        var span = document.createElement('span');
                        span.className = 'word';
                        span.textContent = word;
                        span.style.animationDelay = delay + 's';
                        delay += 0.08;
                        target.appendChild(span);
                        target.appendChild(document.createTextNode(' '));
                    });
                } else {
                    // العنصر الداخلي (زي span الملوّن) نقسمه هو كمان
                    var copy = child.cloneNode(false);
                    target.appendChild(copy);
                    wrapWords(child, copy);
                }
            });
        }
        var fragment = document.createElement('div');
        wrapWords(title, fragment);
        title.innerHTML = fragment.innerHTML;
        // ======عنوان الهيرو :: end======

        // ======الروائح :: start======
        // بيانات كل ريحة: الصورة، والسعر، والنوتات، ولون الرذاذ
        var scents = {
            noir:  { name: 'Oud Noir',    price: 'Best seller · $120', img: 'image/bottle-noir.svg',   img2: 'image/bottle-amber-round.svg', notes: ['Oud', 'Amber', 'Vanilla'],     color: [201, 161, 91]  },
            rose:  { name: 'Rose Velvet', price: 'Floral · $95',       img: 'image/bottle-rose-square.svg', img2: 'image/bottle-rose.svg', notes: ['Rose', 'Peony', 'Musk'],        color: [222, 140, 150] },
            amber: { name: 'Amber Dusk',  price: 'Oriental · $110',    img: 'image/bottle-amber.svg',  img2: 'image/bottle-vanilla.svg',     notes: ['Amber', 'Saffron', 'Tonka'],   color: [226, 160, 80]  },
            fresh: { name: 'Fig Breeze',  price: 'Fresh · $85',        img: 'image/bottle-fresh.svg',  img2: 'image/bottle-fresh-round.svg', notes: ['Fig', 'Bergamot', 'Green tea'], color: [120, 180, 145] }
        };
        var current = 'noir';
        var bottle1 = document.querySelector('.hero .div2 .b1');
        var bottle2 = document.querySelector('.hero .div2 .b2');
        var nameBox = document.querySelector('.hero .div2 .d3 .a2');
        var pickers = document.querySelectorAll('#scentPicker button');

        function swapBottle(box, src, wait) {
            setTimeout(function () {
                box.classList.remove('in');
                box.classList.add('out');
                setTimeout(function () {
                    box.querySelector('img').src = src;
                    box.classList.remove('out');
                    box.classList.add('in');
                }, 450);
            }, wait);
        }

        function setScent(key) {
            if (key === current || !scents[key]) return;
            current = key;
            var s = scents[key];

            // الزر المختار
            pickers.forEach(function (b) {
                b.classList.toggle('active', b.getAttribute('data-scent') === key);
            });

            // ألوان القوس والدائرة (من الـ SCSS)
            hero.setAttribute('data-scent', key);

            // تلف الزجاجات وتتبدل
            swapBottle(bottle1, s.img, 0);
            swapBottle(bottle2, s.img2, 120);

            // اسم الريحة والسعر
            document.getElementById('scentName').textContent = s.name;
            document.getElementById('scentPrice').textContent = s.price;
            nameBox.classList.remove('flip');
            void nameBox.offsetWidth; // نعيد تشغيل الأنيميشن
            nameBox.classList.add('flip');

            // النوتات وحدة وحدة
            var notesBox = document.getElementById('scentNotes');
            notesBox.innerHTML = '';
            s.notes.forEach(function (note, i) {
                var chip = document.createElement('span');
                chip.textContent = note;
                chip.style.animationDelay = (0.4 + i * 0.1) + 's';
                notesBox.appendChild(chip);
            });

            // رشّة عطر 💨
            mist.color = s.color;
            setTimeout(function () { mist.spray(); }, 450);
        }

        pickers.forEach(function (btn) {
            btn.addEventListener('click', function () {
                setScent(btn.getAttribute('data-scent'));
            });
        });

        // الضغط على كرت عائلة العطر بيطلعنا للهيرو ويبدّل الريحة
        document.querySelectorAll('.families .div2 > div').forEach(function (card) {
            card.style.cursor = 'pointer';
            card.addEventListener('click', function (e) {
                // رابط "24 scents" بيفتح المتجر عادي
                if (e.target.closest('a')) return;
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setTimeout(function () { setScent(card.getAttribute('data-scent')); }, 500);
            });
        });
        // ======الروائح :: end======

        // ======رذاذ العطر بالهيرو :: start======
        var mist = makeMist(document.getElementById('mist'), scents.noir.color, { x: 0.46, y: 150, ambient: true });
        // ======رذاذ العطر بالهيرو :: end======

        // ======بارالاكس الماوس :: start======
        // كل طبقة بالهيرو بتتحرك بعكس الماوس بمقدار مختلف، فبيطلع إحساس عمق
        var art = document.getElementById('heroArt');
        var layers = art.querySelectorAll('.layer');
        if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
            hero.addEventListener('mousemove', function (e) {
                var rect = art.getBoundingClientRect();
                var x = (e.clientX - rect.left) / rect.width - 0.5;
                var y = (e.clientY - rect.top) / rect.height - 0.5;
                layers.forEach(function (layer) {
                    var depth = layer.getAttribute('data-depth');
                    layer.style.transform = 'translate(' + (-x * depth) + 'px,' + (-y * depth) + 'px)';
                });
            });
            hero.addEventListener('mouseleave', function () {
                layers.forEach(function (layer) { layer.style.transform = ''; });
            });
        }
        // ======بارالاكس الماوس :: end======



        // ======فلترة الأكثر مبيعاً :: start======
        var tabs = document.querySelectorAll('.best .div1 .m2 button');
        var cards = document.querySelectorAll('.best .div2 > div');
        tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                tabs.forEach(function (t) { t.classList.remove('active'); });
                tab.classList.add('active');
                var filter = tab.getAttribute('data-filter');
                cards.forEach(function (card) {
                    var gender = card.getAttribute('data-gender');
                    var show = filter === 'all' || gender === filter || gender === 'unisex';
                    card.classList.toggle('hide', !show);
                });
            });
        });
        // ======فلترة الأكثر مبيعاً :: end======

        // ======المفضلة والسلة بالرئيسية :: start======
        var wish = getWishlist();
        cards.forEach(function (card) {
            var id = card.getAttribute('data-id');
            var heart = card.querySelector('.a1 .s2');
            paintHeart(heart, wish.indexOf(id) > -1);
            heart.addEventListener('click', function () {
                paintHeart(heart, toggleWish(id));
            });
            var add = card.querySelector('.add');
            add.addEventListener('click', function () {
                markAdded(add);
                addToCart(id, '50ml', 1);
                flyToCart(card.querySelector('.a1 img'), function () { updateCount(true); });
            });
        });
        // ======المفضلة والسلة بالرئيسية :: end======
    }
    // ======index.html :: end======

    // ======shop.html :: start======
    var result = document.querySelector('.result');
    if (result) {

        var grid = document.getElementById('productGrid');
        var countBox = document.getElementById('resultCount');
        var activeBox = document.getElementById('activeFilters');
        var emptyState = document.getElementById('emptyState');
        var searchInput = document.getElementById('searchInput');
        var familyInputs = document.querySelectorAll('#filters input[name="family"]');
        var forButtons = document.querySelectorAll('#filters .d3 button');
        var priceRange = document.getElementById('priceRange');
        var priceValue = document.getElementById('priceValue');
        var topRated = document.getElementById('topRated');
        var onSale = document.getElementById('onSale');
        var sortSelect = document.getElementById('sortSelect');

        // حالة الفلاتر
        var state = { search: '', families: [], gender: 'all', maxPrice: 140, topRated: false, onSale: false, sort: 'featured' };

        // ---------- لو جينا من رابط فيه فلتر (shop.html?family=woody) ----------
        var params = new URLSearchParams(location.search);
        if (params.get('family')) state.families = [params.get('family')];
        if (params.get('for')) state.gender = params.get('for');
        if (params.get('q')) state.search = params.get('q').toLowerCase();

        // عدد العطور بكل عائلة
        document.querySelectorAll('#filters .num').forEach(function (num) {
            var fam = num.getAttribute('data-count');
            num.textContent = products.filter(function (p) { return p.family === fam; }).length;
        });

        // ---------- الفلترة والترتيب ----------
        function filtered() {
            var list = products.filter(function (p) {
                var text = (p.name + ' ' + p.notes.join(' ') + ' ' + p.family).toLowerCase();
                if (state.search && text.indexOf(state.search) === -1) return false;
                if (state.families.length && state.families.indexOf(p.family) === -1) return false;
                if (state.gender !== 'all' && p.gender !== state.gender && p.gender !== 'unisex') return false;
                if (p.price > state.maxPrice) return false;
                if (state.topRated && p.rating < 4.8) return false;
                if (state.onSale && !p.old) return false;
                return true;
            });
            var sorters = {
                featured: function (a, b) { return products.indexOf(a) - products.indexOf(b); },
                low: function (a, b) { return a.price - b.price; },
                high: function (a, b) { return b.price - a.price; },
                rating: function (a, b) { return b.rating - a.rating; },
                new: function (a, b) { return b.date - a.date; }
            };
            return list.sort(sorters[state.sort]);
        }

        // ---------- شارات الفلاتر المختارة ----------
        function chip(label, key, value) {
            return '<button type="button" data-key="' + key + '" data-value="' + (value || '') + '">' + label + ' <i class="fa-solid fa-xmark"></i></button>';
        }
        function renderChips() {
            var html = '';
            if (state.search) html += chip('“' + state.search + '”', 'search');
            state.families.forEach(function (f) { html += chip(familyNames[f], 'family', f); });
            if (state.gender !== 'all') html += chip(state.gender === 'unisex' ? 'Unisex' : 'For ' + state.gender, 'gender');
            if (state.maxPrice < 140) html += chip('Under $' + state.maxPrice, 'price');
            if (state.topRated) html += chip('4.8+ rating', 'topRated');
            if (state.onSale) html += chip('On sale', 'onSale');
            activeBox.innerHTML = html;
        }

        // ---------- نخلي الفورم يطابق الحالة ----------
        function syncForm() {
            searchInput.value = state.search;
            familyInputs.forEach(function (input) { input.checked = state.families.indexOf(input.value) > -1; });
            forButtons.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-for') === state.gender); });
            priceRange.value = state.maxPrice;
            priceValue.textContent = state.maxPrice;
            topRated.checked = state.topRated;
            onSale.checked = state.onSale;
            sortSelect.value = state.sort;
        }

        function render() {
            var list = filtered();
            grid.innerHTML = list.map(cardHTML).join('');
            countBox.textContent = list.length;
            emptyState.classList.toggle('show', list.length === 0);
            renderChips();
        }

        // ---------- الأحداث ----------
        var typing;
        searchInput.addEventListener('input', function () {
            clearTimeout(typing);
            typing = setTimeout(function () {
                state.search = searchInput.value.trim().toLowerCase();
                render();
            }, 250);
        });
        familyInputs.forEach(function (input) {
            input.addEventListener('change', function () {
                state.families = Array.prototype.filter.call(familyInputs, function (i) { return i.checked; }).map(function (i) { return i.value; });
                render();
            });
        });
        forButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                state.gender = btn.getAttribute('data-for');
                syncForm();
                render();
            });
        });
        priceRange.addEventListener('input', function () {
            priceValue.textContent = priceRange.value;
        });
        priceRange.addEventListener('change', function () {
            state.maxPrice = parseInt(priceRange.value, 10);
            render();
        });
        topRated.addEventListener('change', function () { state.topRated = topRated.checked; render(); });
        onSale.addEventListener('change', function () { state.onSale = onSale.checked; render(); });
        sortSelect.addEventListener('change', function () { state.sort = sortSelect.value; render(); });

        function resetAll() {
            state = { search: '', families: [], gender: 'all', maxPrice: 140, topRated: false, onSale: false, sort: state.sort };
            syncForm();
            render();
        }
        document.getElementById('resetFilters').addEventListener('click', resetAll);
        document.getElementById('emptyReset').addEventListener('click', resetAll);

        // حذف فلتر من الشارات
        activeBox.addEventListener('click', function (e) {
            var btn = e.target.closest('button');
            if (!btn) return;
            var key = btn.getAttribute('data-key');
            if (key === 'search') state.search = '';
            if (key === 'family') state.families.splice(state.families.indexOf(btn.getAttribute('data-value')), 1);
            if (key === 'gender') state.gender = 'all';
            if (key === 'price') state.maxPrice = 140;
            if (key === 'topRated') state.topRated = false;
            if (key === 'onSale') state.onSale = false;
            syncForm();
            render();
        });

        // القلب والإضافة للسلة (حدث واحد على الشبكة كلها)
        grid.addEventListener('click', function (e) {
            var card = e.target.closest('.card');
            if (!card) return;
            var id = card.getAttribute('data-id');
            var heart = e.target.closest('.a1 .s2');
            var add = e.target.closest('.add');
            if (heart) {
                paintHeart(heart, toggleWish(id));
            }
            if (add) {
                markAdded(add);
                addToCart(id, '50ml', 1);
                flyToCart(card.querySelector('.a1 img'), function () { updateCount(true); });
            }
        });

        // ---------- فتح وإغلاق الفلاتر بالموبايل ----------
        var filters = document.getElementById('filters');
        var overlay = document.getElementById('filtersOverlay');
        function openFilters(open) {
            filters.classList.toggle('open', open);
            overlay.classList.toggle('open', open);
            document.body.style.overflow = open ? 'hidden' : '';
        }
        document.getElementById('openFilters').addEventListener('click', function () { openFilters(true); });
        document.getElementById('closeFilters').addEventListener('click', function () { openFilters(false); });
        overlay.addEventListener('click', function () { openFilters(false); });

        syncForm();
        render();
    }
    // ======shop.html :: end======

    // ======product.html :: start======
    var detail = document.querySelector('.detail');
    if (detail) {

        // ---------- نجيب المنتج من الرابط (product.html?id=oud-noir) ----------
        var params2 = new URLSearchParams(location.search);
        var product = findProduct(params2.get('id')) || products[0];
        var info = familyInfo[product.family];
        var size = '50ml';
        var qty = 1;
        var sizeScale = 1; // حجم الزجاجة بالصورة

        // ---------- نعبّي الصفحة ----------
        document.title = product.name + ' | Ambera';
        document.getElementById('crumbName').textContent = product.name;
        document.getElementById('pFamily').textContent = familyNames[product.family] + ' · ' + (product.gender === 'unisex' ? 'Unisex' : 'For ' + product.gender);
        document.getElementById('pName').textContent = product.name;
        document.getElementById('pStars').innerHTML = stars(product.rating);
        document.getElementById('pRating').textContent = product.rating + ' · ' + product.reviews + ' reviews';
        document.getElementById('pText').textContent = info.text;
        document.getElementById('mainBadge').textContent = product.badge || '';
        document.getElementById('pNotes').innerHTML = product.notes.map(function (n, i) {
            return '<span style="animation-delay:' + (0.4 + i * 0.08) + 's">' + n + '</span>';
        }).join('');

        var mainImg = document.getElementById('mainImg');
        mainImg.src = product.img;
        mainImg.alt = product.name + ' perfume bottle';
        document.querySelectorAll('#thumbs img').forEach(function (img) { img.src = product.img; });
        document.getElementById('stickyImg').src = product.img;
        document.getElementById('stickyName').textContent = product.name;

        // هرم النوتات
        var pyramid = pyramidFor(product);
        document.querySelectorAll('#pyramid [data-tier]').forEach(function (el) {
            el.textContent = pyramid[el.getAttribute('data-tier')].join(' · ');
        });

        // الثبات والفوحان
        document.getElementById('longBar').setAttribute('data-value', info.longevity);
        document.getElementById('silBar').setAttribute('data-value', info.sillage);
        document.getElementById('longVal').textContent = info.longevity + '%';
        document.getElementById('silVal').textContent = info.sillage + '%';
        document.getElementById('pSeason').textContent = info.season;
        document.getElementById('pTime').textContent = info.time;

        // التقييمات
        document.getElementById('bigRating').textContent = product.rating;
        document.getElementById('bigStars').innerHTML = stars(product.rating);
        document.getElementById('reviewCount').textContent = product.reviews;

        // ---------- السعر حسب الحجم والكمية ----------
        var priceBox = document.getElementById('pPrice');
        var oldBox = document.getElementById('pOld');
        document.querySelectorAll('#sizePicker button').forEach(function (btn) {
            btn.querySelector('.s2').textContent = '$' + priceFor(product, btn.getAttribute('data-size'));
        });

        function updatePrice(animate) {
            var unit = priceFor(product, size);
            priceBox.textContent = '$' + unit;
            oldBox.textContent = product.old ? '$' + Math.round(product.old * sizes[size]) : '';
            document.getElementById('addPrice').textContent = '$' + unit * qty;
            document.getElementById('stickyPrice').textContent = '$' + unit + ' · ' + size;
            if (animate) {
                priceBox.classList.remove('flip');
                void priceBox.offsetWidth;
                priceBox.classList.add('flip');
            }
        }
        updatePrice(false);

        var sizeButtons = document.querySelectorAll('#sizePicker button');
        sizeButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                sizeButtons.forEach(function (b) { b.classList.remove('active'); });
                btn.classList.add('active');
                size = btn.getAttribute('data-size');
                // الزجاجة بتكبر وبتصغر حسب الحجم
                sizeScale = { '30ml': 0.85, '50ml': 1, '100ml': 1.12 }[size];
                mainImg.style.transform = 'scale(' + sizeScale + ')';
                updatePrice(true);
            });
        });

        var qtyBox = document.getElementById('qtyValue');
        function setQty(n) {
            qty = Math.max(1, Math.min(10, n));
            qtyBox.textContent = qty;
            qtyBox.classList.remove('pop');
            void qtyBox.offsetWidth;
            qtyBox.classList.add('pop');
            updatePrice(false);
        }
        document.getElementById('qtyMinus').addEventListener('click', function () { setQty(qty - 1); });
        document.getElementById('qtyPlus').addEventListener('click', function () { setQty(qty + 1); });

        // ---------- معرض الصور ----------
        var mainView = document.getElementById('mainView');
        var thumbs = document.querySelectorAll('#thumbs button');
        thumbs.forEach(function (btn) {
            btn.addEventListener('click', function () {
                thumbs.forEach(function (t) { t.classList.remove('active'); });
                btn.classList.add('active');
                var box = mainView.querySelector('.a1');
                box.classList.add('swap');
                setTimeout(function () {
                    mainView.classList.remove('t2', 't3', 't4');
                    var view = btn.getAttribute('data-view');
                    if (view !== 't1') mainView.classList.add(view);
                    box.classList.remove('swap');
                }, 300);
            });
        });

        // تكبير الزجاجة مع حركة الماوس
        if (window.matchMedia('(pointer: fine)').matches) {
            mainView.addEventListener('mousemove', function (e) {
                var rect = mainView.getBoundingClientRect();
                var x = ((e.clientX - rect.left) / rect.width) * 100;
                var y = ((e.clientY - rect.top) / rect.height) * 100;
                mainImg.style.transformOrigin = x + '% ' + y + '%';
                mainImg.style.transform = 'scale(' + (1.5 * sizeScale) + ')';
            });
            mainView.addEventListener('mouseleave', function () {
                mainImg.style.transformOrigin = '';
                mainImg.style.transform = 'scale(' + sizeScale + ')';
            });
        }

        // ---------- الإضافة للسلة مع رشّة عطر ----------
        var familyColors = { woody: [201, 161, 91], floral: [222, 140, 150], oriental: [226, 160, 80], fresh: [120, 180, 145] };
        var productMist = makeMist(document.getElementById('productMist'), familyColors[product.family], { x: 0.5, y: 190, ambient: false });
        var addBtn = document.getElementById('addBtn');
        var stickyAdd = document.getElementById('stickyAdd');
        var addedMsg = document.getElementById('addedMsg');

        function addProduct(btn) {
            addToCart(product.id, size, qty);
            productMist.spray();
            btn.classList.add('added');
            var label = btn.querySelector('.s1') || btn;
            var oldText = label.textContent;
            label.textContent = 'Added ✓';
            setTimeout(function () {
                btn.classList.remove('added');
                label.textContent = oldText;
            }, 1600);
            addedMsg.innerHTML = qty + ' × ' + product.name + ' (' + size + ') added to your cart. <a href="cart.html">View cart</a>';
            flyToCart(mainImg, function () { updateCount(true); });
        }
        addBtn.addEventListener('click', function () { addProduct(addBtn); });
        stickyAdd.addEventListener('click', function () { addProduct(stickyAdd); });

        // ---------- المفضلة ----------
        var wishBtn = document.getElementById('wishBtn');
        paintHeart(wishBtn, getWishlist().indexOf(product.id) > -1);
        wishBtn.addEventListener('click', function () {
            paintHeart(wishBtn, toggleWish(product.id));
        });

        // ---------- الأسئلة (تفتح وتسكر) ----------
        document.querySelectorAll('.detail .d11 .a1').forEach(function (item) {
            var btn = item.querySelector('.s1');
            btn.addEventListener('click', function () {
                var open = item.classList.toggle('open');
                btn.setAttribute('aria-expanded', open);
            });
        });

        // ---------- منتجات مشابهة: نفس العائلة أول إشي ----------
        var related = products.filter(function (p) { return p.id !== product.id; })
            .sort(function (a, b) {
                return (b.family === product.family) - (a.family === product.family) || b.rating - a.rating;
            })
            .slice(0, 4);
        var relatedGrid = document.getElementById('relatedGrid');
        relatedGrid.innerHTML = related.map(cardHTML).join('');
        relatedGrid.addEventListener('click', function (e) {
            var card = e.target.closest('.card');
            if (!card) return;
            var id = card.getAttribute('data-id');
            var heart = e.target.closest('.a1 .s2');
            var add = e.target.closest('.add');
            if (heart) paintHeart(heart, toggleWish(id));
            if (add) {
                markAdded(add);
                addToCart(id, '50ml', 1);
                flyToCart(card.querySelector('.a1 img'), function () { updateCount(true); });
            }
        });

        // ---------- شريط الشراء بالموبايل: يظهر لما زر الإضافة يختفي ----------
        var sticky = document.getElementById('stickyBar');
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                var past = !entries[0].isIntersecting && entries[0].boundingClientRect.top < 0;
                sticky.classList.toggle('show', past);
            }).observe(document.getElementById('buyBox'));
        }
    }
    // ======product.html :: end======

    // ======cart.html :: start======
    var bag = document.querySelector('.bag');
    if (bag) {

        var itemsBox = document.getElementById('cartItems');
        var bagFull = document.getElementById('bagFull');
        var bagEmpty = document.getElementById('bagEmpty');
        var giftWrap = document.getElementById('giftWrap');
        var codeForm = document.getElementById('codeForm');
        var codeInput = document.getElementById('codeInput');
        var codeMsg = document.getElementById('codeMsg');
        var FREE_SHIPPING = 80;
        var SHIPPING_COST = 8;

        // أكواد الخصم (من القسم المشترك)
        var codes = discountCodes;
        var discountCode = null;
        try { discountCode = localStorage.getItem('ambera-discount'); } catch (e) {}
        try { giftWrap.checked = localStorage.getItem('ambera-gift') === '1'; } catch (e) {}

        // ---------- حساب المجاميع (بنستخدمها كمان بصفحة الدفع) ----------
        function totals() {
            return calcTotals(discountCode, 'standard');
        }

        function renderSummary() {
            var t = totals();
            countTo(document.getElementById('sumSubtotal'), t.subtotal, '');
            countTo(document.getElementById('sumTotal'), t.total, '');
            document.getElementById('sumShipping').textContent = t.shipping === 0 ? 'Free' : '$' + t.shipping;

            var row = document.getElementById('discountRow');
            row.classList.toggle('show', t.discount > 0);
            document.getElementById('discountName').textContent = discountCode || '';
            document.getElementById('sumDiscount').textContent = '−$' + t.discount;

            // شريط الشحن المجاني
            var left = FREE_SHIPPING - t.subtotal;
            var shipBox = bag.querySelector('.div1 .d1');
            var wasFree = shipBox.classList.contains('free');
            if (left > 0) {
                document.getElementById('shipText').innerHTML = 'You\'re <b>$' + left + '</b> away from free shipping';
                shipBox.classList.remove('free');
            } else {
                document.getElementById('shipText').innerHTML = 'You\'ve unlocked <b>free shipping</b> ✨';
                if (!wasFree) shipBox.classList.add('free');
            }
            document.getElementById('shipBar').style.width = Math.min(100, t.subtotal / FREE_SHIPPING * 100) + '%';
        }

        // ---------- رسم المنتجات ----------
        function itemHTML(item, i) {
            var p = findProduct(item.id);
            if (!p) return '';
            var unit = priceFor(p, item.size);
            return '' +
                '<div class="item" data-id="' + p.id + '" data-size="' + item.size + '" style="animation-delay:' + (i * 0.08) + 's">' +
                    '<div class="a1">' +
                        '<a href="product.html?id=' + p.id + '" class="s1"><img src="' + p.img + '" alt="' + p.name + '"></a>' +
                        '<div class="s2">' +
                            '<p class="n1">' + familyNames[p.family] + '</p>' +
                            '<a href="product.html?id=' + p.id + '" class="n2">' + p.name + '</a>' +
                            '<p class="n3">' + item.size + ' · $' + unit + ' each</p>' +
                            '<button type="button" class="n4 remove"><i class="fa-regular fa-trash-can"></i> Remove</button>' +
                        '</div>' +
                    '</div>' +
                    '<div class="a2">' +
                        '<div class="qty">' +
                            '<button type="button" class="minus" aria-label="Decrease quantity"><i class="fa-solid fa-minus"></i></button>' +
                            '<span>' + item.qty + '</span>' +
                            '<button type="button" class="plus" aria-label="Increase quantity"><i class="fa-solid fa-plus"></i></button>' +
                        '</div>' +
                    '</div>' +
                    '<p class="a3">$' + unit * item.qty + '</p>' +
                '</div>';
        }

        function renderCart() {
            var cart = getCart();
            var empty = cart.length === 0;
            bagFull.classList.toggle('hide', empty);
            bagEmpty.classList.toggle('show', empty);
            itemsBox.innerHTML = cart.map(itemHTML).join('');
            renderSummary();
            renderRelated();
        }

        // ---------- تعديل الكمية والحذف ----------
        var lastRemoved = null;
        var toast = document.getElementById('toast');
        var toastTimer;

        function showToast(text) {
            document.getElementById('toastText').textContent = text;
            toast.classList.add('show');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 4500);
        }

        itemsBox.addEventListener('click', function (e) {
            var row = e.target.closest('.item');
            if (!row) return;
            var id = row.getAttribute('data-id');
            var itemSize = row.getAttribute('data-size');
            var cart = getCart();
            var index = -1;
            cart.forEach(function (item, i) { if (item.id === id && item.size === itemSize) index = i; });
            if (index === -1) return;
            var item = cart[index];

            if (e.target.closest('.plus') || e.target.closest('.minus')) {
                item.qty = Math.max(1, Math.min(10, item.qty + (e.target.closest('.plus') ? 1 : -1)));
                saveCart(cart);
                var span = row.querySelector('.qty span');
                span.textContent = item.qty;
                span.classList.remove('pop');
                void span.offsetWidth;
                span.classList.add('pop');
                row.querySelector('.a3').textContent = '$' + priceFor(findProduct(id), itemSize) * item.qty;
                updateCount(true);
                renderSummary();
            }

            if (e.target.closest('.remove')) {
                lastRemoved = { item: item, index: index };
                row.classList.add('removing');
                setTimeout(function () {
                    var fresh = getCart();
                    fresh.splice(index, 1);
                    saveCart(fresh);
                    updateCount(true);
                    renderCart();
                    showToast(findProduct(id).name + ' removed');
                }, 400);
            }
        });

        // التراجع عن الحذف
        document.getElementById('undoBtn').addEventListener('click', function () {
            if (!lastRemoved) return;
            var cart = getCart();
            cart.splice(lastRemoved.index, 0, lastRemoved.item);
            saveCart(cart);
            lastRemoved = null;
            toast.classList.remove('show');
            updateCount(true);
            renderCart();
        });

        // ---------- كود الخصم ----------
        codeForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var value = codeInput.value.trim().toUpperCase();
            if (codes[value]) {
                discountCode = value;
                try { localStorage.setItem('ambera-discount', value); } catch (err) {}
                codeMsg.className = 'd4 success';
                codeMsg.textContent = 'Code ' + value + ' applied — ' + codes[value].label;
                codeInput.value = '';
            } else {
                codeMsg.className = 'd4 error';
                codeMsg.textContent = value ? 'That code isn\'t valid. Try AMBERA10.' : 'Enter a discount code first.';
                codeInput.classList.remove('shake');
                void codeInput.offsetWidth;
                codeInput.classList.add('shake');
            }
            renderSummary();
        });
        codeInput.addEventListener('input', function () { codeInput.classList.remove('shake'); });
        if (discountCode && codes[discountCode]) {
            codeMsg.className = 'd4 success';
            codeMsg.textContent = 'Code ' + discountCode + ' applied — ' + codes[discountCode].label;
        }

        // تغليف الهدية
        giftWrap.addEventListener('change', function () {
            try { localStorage.setItem('ambera-gift', giftWrap.checked ? '1' : '0'); } catch (err) {}
        });

        // ---------- اقتراحات: عطور مش موجودة بالسلة ----------
        var relatedGrid2 = document.getElementById('relatedGrid');
        function renderRelated() {
            var inCart = getCart().map(function (i) { return i.id; });
            var list = products.filter(function (p) { return inCart.indexOf(p.id) === -1; })
                .sort(function (a, b) { return b.rating - a.rating; })
                .slice(0, 4);
            relatedGrid2.innerHTML = list.map(cardHTML).join('');
        }
        relatedGrid2.addEventListener('click', function (e) {
            var card = e.target.closest('.card');
            if (!card) return;
            var id = card.getAttribute('data-id');
            var heart = e.target.closest('.a1 .s2');
            var add = e.target.closest('.add');
            if (heart) paintHeart(heart, toggleWish(id));
            if (add) {
                markAdded(add);
                addToCart(id, '50ml', 1);
                flyToCart(card.querySelector('.a1 img'), function () {
                    updateCount(true);
                    renderCart();
                });
            }
        });

        renderCart();
    }
    // ======cart.html :: end======

    // ======البحث (بكل الصفحات) :: start======
    var finder = document.getElementById('finder');
    if (finder) {
        var finderInput = document.getElementById('finderInput');
        var finderResults = document.getElementById('finderResults');

        function openFinder() {
            finder.classList.add('open');
            finder.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            setTimeout(function () { finderInput.focus(); }, 150);
            // نسكر قائمة الموبايل لو مفتوحة
            if (menu.classList.contains('show')) {
                bootstrap.Collapse.getOrCreateInstance(menu).hide();
            }
        }
        function closeFinder() {
            finder.classList.remove('open');
            finder.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        }

        document.querySelectorAll('.openSearch').forEach(function (btn) {
            btn.addEventListener('click', openFinder);
        });
        document.getElementById('finderClose').addEventListener('click', closeFinder);
        finder.addEventListener('click', function (e) {
            if (!e.target.closest('.all')) closeFinder();
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && finder.classList.contains('open')) closeFinder();
            // زر / بيفتح البحث
            if (e.key === '/' && !finder.classList.contains('open') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
                e.preventDefault();
                openFinder();
            }
        });

        // نلوّن الكلمة اللي بحثنا عنها
        function highlight(text, query) {
            var safe = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            return text.replace(new RegExp('(' + safe + ')', 'ig'), '<mark>$1</mark>');
        }

        function runSearch() {
            var q = finderInput.value.trim().toLowerCase();
            if (!q) {
                finderResults.innerHTML = '';
                return;
            }
            var hits = products.filter(function (p) {
                return (p.name + ' ' + p.notes.join(' ') + ' ' + p.family).toLowerCase().indexOf(q) > -1;
            }).slice(0, 6);
            if (!hits.length) {
                finderResults.innerHTML = '<p class="none">No scents found for “' + q.replace(/</g, '&lt;') + '”. Try oud, rose or fresh.</p>';
                return;
            }
            finderResults.innerHTML = hits.map(function (p, i) {
                return '' +
                    '<a href="product.html?id=' + p.id + '" class="hit" style="animation-delay:' + (i * 0.05) + 's">' +
                        '<span class="s1"><img src="' + p.img + '" alt=""></span>' +
                        '<span class="s2">' +
                            '<span class="n1">' + highlight(p.name, q) + '</span>' +
                            '<span class="n2">' + familyNames[p.family] + ' · ' + p.notes.join(', ') + '</span>' +
                        '</span>' +
                        '<span class="s3">$' + p.price + '</span>' +
                    '</a>';
            }).join('');
        }
        finderInput.addEventListener('input', runSearch);
        finderInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                var first = finderResults.querySelector('.hit');
                location.href = first ? first.getAttribute('href') : 'shop.html?q=' + encodeURIComponent(finderInput.value.trim());
            }
        });
        document.querySelectorAll('#finderPopular button').forEach(function (chip) {
            chip.addEventListener('click', function () {
                finderInput.value = chip.textContent;
                runSearch();
                finderInput.focus();
            });
        });
    }
    // ======البحث (بكل الصفحات) :: end======

    // ======التحقق من الخانات (مشترك) :: start======
    var emailRule = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    // بترجع رسالة الخطأ، أو فاضي لو الخانة صح
    function checkField(input) {
        var value = input.value.trim();
        var type = input.getAttribute('type');
        if (input.tagName === 'SELECT') return value ? '' : 'Please choose an option.';
        if (!value) return 'This field is required.';
        if (type === 'email' && !emailRule.test(value)) return 'Enter a valid email address.';
        if (type === 'tel' && value.replace(/\D/g, '').length < 7) return 'Enter a valid phone number.';
        if (input.tagName === 'TEXTAREA' && value.length < 10) return 'Please write at least 10 characters.';
        if (type === 'text' && value.length < 2) return 'Too short.';
        return '';
    }
    function showField(input, message) {
        var field = input.closest('.field');
        field.classList.remove('invalid', 'valid');
        void field.offsetWidth;
        field.classList.add(message ? 'invalid' : 'valid');
        field.querySelector('.err').textContent = message;
        return !message;
    }
    // نتحقق من مجموعة خانات، ونرجع true لو كلها صح
    function validateAll(inputs, custom) {
        var ok = true;
        var firstBad = null;
        inputs.forEach(function (input) {
            var message = custom && custom(input);
            if (message === undefined || message === null) message = checkField(input);
            if (!showField(input, message)) {
                ok = false;
                if (!firstBad) firstBad = input;
            }
        });
        if (firstBad) firstBad.focus();
        return ok;
    }
    // لما نرجع نكتب بالخانة بتختفي رسالة الخطأ
    document.querySelectorAll('.field input, .field select, .field textarea').forEach(function (input) {
        input.addEventListener('input', function () {
            var field = input.closest('.field');
            if (field.classList.contains('invalid')) {
                field.classList.remove('invalid');
                field.querySelector('.err').textContent = '';
            }
        });
    });
    // ======التحقق من الخانات (مشترك) :: end======

    // ======checkout.html :: start======
    var checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {

        var shipMethod = 'standard';
        var payMethod = 'card';
        var coCode = savedCode();
        var gift = false;
        try { gift = localStorage.getItem('ambera-gift') === '1'; } catch (e) {}

        // السلة فاضية؟
        if (getCart().length === 0) {
            document.getElementById('payFull').classList.add('hide');
            document.getElementById('payEmpty').classList.add('show');
        }

        // ---------- ملخص الطلب ----------
        function miniHTML(item) {
            var p = findProduct(item.id);
            if (!p) return '';
            return '' +
                '<div class="mini">' +
                    '<div class="s1"><img src="' + p.img + '" alt="' + p.name + '"><span>' + item.qty + '</span></div>' +
                    '<div class="s2"><p class="n1">' + p.name + '</p><p class="n2">' + item.size + '</p></div>' +
                    '<p class="s3">$' + priceFor(p, item.size) * item.qty + '</p>' +
                '</div>';
        }
        document.getElementById('miniItems').innerHTML = getCart().map(miniHTML).join('');
        document.getElementById('coGiftRow').classList.toggle('show', gift);

        function renderCheckout() {
            var t = calcTotals(coCode, shipMethod);
            countTo(document.getElementById('coSubtotal'), t.subtotal, '');
            countTo(document.getElementById('coTotal'), t.total, '');
            document.getElementById('placeTotal').textContent = '$' + t.total;
            document.getElementById('coShipping').textContent = t.shipping === 0 ? 'Free' : '$' + t.shipping;
            document.getElementById('coDiscountRow').classList.toggle('show', t.discount > 0);
            document.getElementById('coCode').textContent = coCode || '';
            document.getElementById('coDiscount').textContent = '−$' + t.discount;
            // سعر الشحن العادي
            document.getElementById('stdPrice').textContent = calcTotals(coCode, 'standard').shipping === 0 ? 'Free' : '$8';
        }
        renderCheckout();

        // ---------- الخطوات ----------
        var steps = checkoutForm.querySelectorAll('.step');
        function openStep(n) {
            steps.forEach(function (step) {
                step.classList.toggle('open', step.getAttribute('data-step') === String(n));
            });
            var current = checkoutForm.querySelector('.step[data-step="' + n + '"]');
            setTimeout(function () {
                var top = current.getBoundingClientRect().top + window.scrollY - 110;
                if (current.getBoundingClientRect().top < 90) window.scrollTo({ top: top, behavior: 'smooth' });
            }, 350);
        }

        function stepValid(n) {
            var step = checkoutForm.querySelector('.step[data-step="' + n + '"]');
            if (n === 1) {
                return validateAll(step.querySelectorAll('.row1 input, .row1 select'));
            }
            if (n === 3 && payMethod === 'card') {
                return validateAll(step.querySelectorAll('.row1 input'), cardRule);
            }
            return true;
        }

        function summary(n) {
            var f = checkoutForm.elements;
            if (n === 1) return f.first.value.trim() + ' ' + f.last.value.trim() + ' · ' + f.city.value.trim() + ', ' + f.country.value;
            if (n === 2) return shipMethod === 'express' ? 'Express · $15' : 'Standard · ' + document.getElementById('stdPrice').textContent;
            return '';
        }

        checkoutForm.querySelectorAll('.next[data-next]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var next = parseInt(btn.getAttribute('data-next'), 10);
                var current = next - 1;
                if (!stepValid(current)) return;
                var step = checkoutForm.querySelector('.step[data-step="' + current + '"]');
                step.classList.add('done');
                step.querySelector('[data-summary]').textContent = summary(current);
                openStep(next);
            });
        });
        checkoutForm.querySelectorAll('.edit').forEach(function (btn) {
            btn.addEventListener('click', function () {
                openStep(btn.closest('.step').getAttribute('data-step'));
            });
        });

        // ---------- طريقة الشحن ----------
        checkoutForm.querySelectorAll('input[name="ship"]').forEach(function (radio) {
            radio.addEventListener('change', function () {
                shipMethod = radio.value;
                renderCheckout();
            });
        });

        // ---------- طريقة الدفع ----------
        var payTabs = checkoutForm.querySelectorAll('.tabs button');
        payTabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                payMethod = tab.getAttribute('data-method');
                payTabs.forEach(function (t) {
                    t.classList.toggle('active', t === tab);
                    t.setAttribute('aria-selected', t === tab);
                });
                checkoutForm.querySelectorAll('.method').forEach(function (panel) {
                    panel.classList.toggle('show', panel.getAttribute('data-panel') === payMethod);
                });
            });
        });

        // ---------- البطاقة: الكتابة بتظهر على المعاينة ----------
        var fCard = document.getElementById('fCard');
        var fCardName = document.getElementById('fCardName');
        var fExp = document.getElementById('fExp');
        var fCvc = document.getElementById('fCvc');
        var flip = document.getElementById('cardFlip');

        fCard.addEventListener('input', function () {
            var digits = fCard.value.replace(/\D/g, '').slice(0, 16);
            fCard.value = digits.replace(/(.{4})/g, '$1 ').trim();
            var shown = (digits + '••••••••••••••••').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
            document.getElementById('cardNumberView').textContent = shown;
            // نوع البطاقة من أول رقم
            var brand = { '4': 'fa-cc-visa', '5': 'fa-cc-mastercard', '3': 'fa-cc-amex' }[digits[0]] || 'fa-cc-visa';
            document.getElementById('cardBrand').className = 'fa-brands ' + brand;
        });
        fCardName.addEventListener('input', function () {
            document.getElementById('cardNameView').textContent = fCardName.value.trim().toUpperCase() || 'YOUR NAME';
        });
        fExp.addEventListener('input', function () {
            var d = fExp.value.replace(/\D/g, '').slice(0, 4);
            fExp.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
            document.getElementById('cardExpView').textContent = fExp.value || 'MM/YY';
        });
        fCvc.addEventListener('input', function () {
            fCvc.value = fCvc.value.replace(/\D/g, '').slice(0, 4);
            document.getElementById('cardCvcView').textContent = fCvc.value ? fCvc.value.replace(/./g, '•') : '•••';
        });
        // البطاقة بتلف لما نكتب الـ CVC
        fCvc.addEventListener('focus', function () { flip.classList.add('back-side'); });
        fCvc.addEventListener('blur', function () { flip.classList.remove('back-side'); });

        // فحص رقم البطاقة (خوارزمية Luhn)
        function luhn(number) {
            var sum = 0;
            var double = false;
            for (var i = number.length - 1; i >= 0; i--) {
                var n = parseInt(number[i], 10);
                if (double) {
                    n *= 2;
                    if (n > 9) n -= 9;
                }
                sum += n;
                double = !double;
            }
            return sum % 10 === 0;
        }
        function cardRule(input) {
            var v = input.value.trim();
            if (input === fCard) {
                var digits = v.replace(/\D/g, '');
                if (digits.length < 16) return 'Enter the 16-digit card number.';
                if (!luhn(digits)) return 'This card number isn\'t valid. Try 4242 4242 4242 4242.';
                return '';
            }
            if (input === fCardName) return v.length < 3 ? 'Enter the name on the card.' : '';
            if (input === fExp) {
                var m = /^(\d{2})\/(\d{2})$/.exec(v);
                if (!m || +m[1] < 1 || +m[1] > 12) return 'Use the format MM/YY.';
                var now = new Date();
                var exp = new Date(2000 + +m[2], +m[1], 0);
                return exp < now ? 'This card has expired.' : '';
            }
            if (input === fCvc) return v.length < 3 ? 'Enter the 3 or 4 digit code.' : '';
            return null;
        }

        // ---------- تأكيد الطلب ----------
        checkoutForm.addEventListener('submit', function (e) {
            e.preventDefault();
            // نتأكد من الخطوة الأولى
            if (!stepValid(1)) {
                openStep(1);
                return;
            }
            if (!stepValid(3)) return;
            var f = checkoutForm.elements;
            var t = calcTotals(coCode, shipMethod);
            var order = {
                number: '#AMB-' + Math.floor(10000 + Math.random() * 90000),
                date: Date.now(),
                name: f.first.value.trim(),
                email: f.email.value.trim(),
                address: f.address.value.trim() + ', ' + f.city.value.trim() + ', ' + f.country.value,
                method: shipMethod,
                payment: payMethod === 'card' ? 'Card ending ' + fCard.value.replace(/\D/g, '').slice(-4) : (payMethod === 'paypal' ? 'PayPal' : 'Cash on delivery'),
                items: getCart(),
                totals: t,
                gift: gift
            };
            var btn = document.getElementById('placeOrder');
            btn.classList.add('loading');
            btn.innerHTML = '<i class="fa-solid fa-spinner"></i> Placing your order…';
            setTimeout(function () {
                try {
                    localStorage.setItem('ambera-last-order', JSON.stringify(order));
                    localStorage.removeItem('ambera-discount');
                    localStorage.removeItem('ambera-gift');
                } catch (err) {}
                saveCart([]);
                location.href = 'order.html';
            }, 1400);
        });
    }
    // ======checkout.html :: end======

    // ======order.html :: start======
    var orderFull = document.getElementById('orderFull');
    if (orderFull) {
        var order = null;
        try { order = JSON.parse(localStorage.getItem('ambera-last-order')); } catch (e) {}

        if (!order) {
            orderFull.classList.add('hide');
            document.getElementById('orderEmpty').classList.add('show');
        } else {
            var dateText = function (ms) {
                return new Date(ms).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
            };
            document.getElementById('oName').textContent = order.name;
            document.getElementById('oNumber').textContent = order.number;
            document.getElementById('oEmail').textContent = order.email;
            document.getElementById('oPlaced').textContent = dateText(order.date);
            document.getElementById('oArrive').textContent = 'By ' + dateText(order.date + (order.method === 'express' ? 2 : 7) * 86400000);
            document.getElementById('oItems').innerHTML = order.items.map(function (item) {
                var p = findProduct(item.id);
                if (!p) return '';
                return '' +
                    '<div class="mini">' +
                        '<div class="s1"><img src="' + p.img + '" alt="' + p.name + '"><span>' + item.qty + '</span></div>' +
                        '<div class="s2"><p class="n1">' + p.name + '</p><p class="n2">' + item.size + '</p></div>' +
                        '<p class="s3">$' + priceFor(p, item.size) * item.qty + '</p>' +
                    '</div>';
            }).join('');
            var t = order.totals;
            document.getElementById('oSubtotal').textContent = '$' + t.subtotal;
            document.getElementById('oDiscountRow').classList.toggle('show', t.discount > 0);
            document.getElementById('oDiscount').textContent = '−$' + t.discount;
            document.getElementById('oShipping').textContent = t.shipping === 0 ? 'Free' : '$' + t.shipping;
            document.getElementById('oTotal').textContent = '$' + t.total;
            document.getElementById('oAddress').textContent = order.address;
            document.getElementById('oMethod').textContent = (order.method === 'express' ? 'Express' : 'Standard') + (order.gift ? ' · Gift wrapped' : '');
            document.getElementById('oPayment').textContent = order.payment;

            // احتفال: رشّات ذهبية
            var party = makeMist(document.getElementById('orderMist'), [201, 161, 91], { x: 0.5, y: 116, ambient: true });
            setTimeout(party.spray, 1000);
            setTimeout(party.spray, 1500);
        }
    }
    // ======order.html :: end======

    // ======wishlist.html :: start======
    var wishGrid = document.getElementById('wishGrid');
    if (wishGrid) {
        var wishEmpty = document.getElementById('wishEmpty');
        var addAllBtn = document.getElementById('addAllBtn');

        function renderWish() {
            var list = getWishlist().map(findProduct).filter(Boolean);
            wishGrid.innerHTML = list.map(cardHTML).join('');
            document.getElementById('wishCount').textContent = list.length;
            wishEmpty.classList.toggle('show', list.length === 0);
            addAllBtn.disabled = list.length === 0;
        }

        wishGrid.addEventListener('click', function (e) {
            var card = e.target.closest('.card');
            if (!card) return;
            var id = card.getAttribute('data-id');
            // القلب هون بيشيل العطر من المفضلة
            if (e.target.closest('.a1 .s2')) {
                toggleWish(id);
                card.classList.add('leaving');
                setTimeout(renderWish, 400);
            }
            var add = e.target.closest('.add');
            if (add) {
                markAdded(add);
                addToCart(id, '50ml', 1);
                flyToCart(card.querySelector('.a1 img'), function () { updateCount(true); });
            }
        });

        addAllBtn.addEventListener('click', function () {
            var list = getWishlist();
            list.forEach(function (id) { addToCart(id, '50ml', 1); });
            flyToCart(wishGrid.querySelector('.card .a1 img'), function () { updateCount(true); });
            addAllBtn.innerHTML = '<i class="fa-solid fa-check"></i> Added ' + list.length + ' to cart';
            setTimeout(function () {
                addAllBtn.innerHTML = '<i class="fa-solid fa-bag-shopping"></i> Add all to cart';
            }, 2000);
        });

        renderWish();
    }
    // ======wishlist.html :: end======

    // ======story.html :: start======
    var tale = document.querySelector('.tale');
    if (tale) {
        // رذاذ هادي بالهيرو
        makeMist(document.getElementById('taleMist'), [201, 161, 91], { x: 0.5, y: 100, ambient: true });

        // ---------- الأرقام بتعدّ لما نوصلها ----------
        var counters = document.querySelectorAll('.stats .counter');
        function runCounter(el) {
            var to = parseInt(el.getAttribute('data-to'), 10);
            var startTime = null;
            function step(time) {
                if (!startTime) startTime = time;
                var progress = Math.min((time - startTime) / 1600, 1);
                el.textContent = Math.round(to * (1 - Math.pow(1 - progress, 3)));
                if (progress < 1) requestAnimationFrame(step);
            }
            if (reduceMotion) { el.textContent = to; return; }
            requestAnimationFrame(step);
        }
        if ('IntersectionObserver' in window) {
            var counterObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        runCounter(entry.target);
                        counterObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.6 });
            counters.forEach(function (c) { counterObserver.observe(c); });
        } else {
            counters.forEach(runCounter);
        }

        // ---------- خط المراحل بيتعبى مع السكرول ----------
        var processLine = document.getElementById('processLine');
        var lineFill = processLine.querySelector('.line span');
        var processSteps = processLine.querySelectorAll('.m1, .m2, .m3, .m4');
        function onProcessScroll() {
            var rect = processLine.getBoundingClientRect();
            var view = window.innerHeight;
            // من لما يوصل نص الشاشة لحد ما يطلع
            var progress = (view * 0.75 - rect.top) / (rect.height + view * 0.25);
            progress = Math.max(0, Math.min(1, progress));
            var vertical = window.matchMedia('(max-width: 767.98px)').matches;
            lineFill.style.width = vertical ? '100%' : progress * 100 + '%';
            lineFill.style.height = vertical ? progress * 100 + '%' : '100%';
            processSteps.forEach(function (step, i) {
                step.classList.toggle('lit', progress >= i / processSteps.length + 0.05 || (reduceMotion && progress > 0));
            });
        }
        onProcessScroll();
        window.addEventListener('scroll', onProcessScroll, { passive: true });
        window.addEventListener('resize', onProcessScroll);
    }
    // ======story.html :: end======

    // ======login.html :: start======
    var access = document.querySelector('.access');
    if (access) {
        makeMist(document.getElementById('accessMist'), [201, 161, 91], { x: 0.5, y: 120, ambient: true });

        // ---------- التبويبات ----------
        var tabsBox = access.querySelector('.div2 .d1');
        var accessTabs = tabsBox.querySelectorAll('button');
        function showTab(name) {
            accessTabs.forEach(function (t) {
                var on = t.getAttribute('data-tab') === name;
                t.classList.toggle('active', on);
                t.setAttribute('aria-selected', on);
            });
            tabsBox.classList.toggle('second', name === 'register');
            access.querySelectorAll('form[data-form]').forEach(function (form) {
                form.classList.toggle('show', form.getAttribute('data-form') === name);
            });
        }
        accessTabs.forEach(function (t) {
            t.addEventListener('click', function () { showTab(t.getAttribute('data-tab')); });
        });
        if (location.hash === '#register') showTab('register');

        // ---------- إظهار كلمة السر ----------
        access.querySelectorAll('.eye').forEach(function (eye) {
            eye.addEventListener('click', function () {
                var input = eye.parentNode.querySelector('input');
                var show = input.type === 'password';
                input.type = show ? 'text' : 'password';
                eye.querySelector('i').className = show ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
                eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
            });
        });

        // ---------- قوة كلمة السر ----------
        var rPass = document.getElementById('rPass');
        var strength = access.querySelector('.strength');
        rPass.addEventListener('input', function () {
            var v = rPass.value;
            var score = 0;
            if (v.length >= 8) score++;
            if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
            if (/\d/.test(v)) score++;
            if (/[^A-Za-z0-9]/.test(v)) score++;
            strength.className = 'strength' + (v ? ' s' + Math.max(1, score) : '');
        });

        function passRule(input) {
            if (input.type === 'password' || input.id === 'lPass' || input.id === 'rPass') {
                if (!input.value) return 'Enter your password.';
                if (input.id === 'rPass' && input.value.length < 8) return 'Use at least 8 characters.';
                return '';
            }
            return null;
        }

        // ---------- تسجيل الدخول ----------
        var loginForm = document.getElementById('loginForm');
        loginForm.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!validateAll(loginForm.querySelectorAll('input:not([type="checkbox"])'), passRule)) return;
            var saved = null;
            try { saved = JSON.parse(localStorage.getItem('ambera-user')); } catch (err) {}
            var email = document.getElementById('lEmail').value.trim();
            var name = saved && saved.email === email ? saved.name.split(' ')[0] : email.split('@')[0];
            var msg = loginForm.querySelector('.msg');
            msg.className = 'msg success';
            msg.textContent = 'Welcome back, ' + name + '! Taking you home…';
            setTimeout(function () { location.href = 'index.html'; }, 1500);
        });

        // ---------- حساب جديد ----------
        var registerForm = document.getElementById('registerForm');
        registerForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var ok = validateAll(registerForm.querySelectorAll('input:not([type="checkbox"])'), passRule);
            var terms = document.getElementById('rTerms');
            registerForm.querySelector('.err.terms').textContent = terms.checked ? '' : 'Please accept the terms to continue.';
            if (!ok || !terms.checked) return;
            var user = { name: document.getElementById('rName').value.trim(), email: document.getElementById('rEmail').value.trim() };
            try {
                localStorage.setItem('ambera-user', JSON.stringify(user));
                localStorage.setItem('ambera-discount', 'AMBERA10');
            } catch (err) {}
            var msg = registerForm.querySelector('.msg');
            msg.className = 'msg success';
            msg.textContent = 'Welcome, ' + user.name.split(' ')[0] + '! Your 10% code AMBERA10 is waiting in your cart.';
            setTimeout(function () { location.href = 'shop.html'; }, 2200);
        });
    }
    // ======login.html :: end======

    // ======contact.html :: start======
    var contactForm = document.getElementById('contactForm');
    if (contactForm) {
        var cMessage = document.getElementById('cMessage');
        var contactDone = document.getElementById('contactDone');
        cMessage.addEventListener('input', function () {
            document.getElementById('cCount').textContent = cMessage.value.length;
        });
        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!validateAll(contactForm.querySelectorAll('.field input, .field select, .field textarea'))) return;
            contactDone.classList.add('show');
        });
        document.getElementById('contactAgain').addEventListener('click', function () {
            contactForm.reset();
            document.getElementById('cCount').textContent = '0';
            contactForm.querySelectorAll('.field').forEach(function (f) { f.classList.remove('valid', 'invalid'); });
            contactDone.classList.remove('show');
        });

        // ---------- الأسئلة: وحدة مفتوحة بس ----------
        var faqItems = document.querySelectorAll('.faq .item');
        faqItems.forEach(function (item) {
            var btn = item.querySelector('.a1');
            btn.addEventListener('click', function () {
                var willOpen = !item.classList.contains('open');
                faqItems.forEach(function (other) {
                    other.classList.remove('open');
                    other.querySelector('.a1').setAttribute('aria-expanded', 'false');
                });
                if (willOpen) {
                    item.classList.add('open');
                    btn.setAttribute('aria-expanded', 'true');
                }
            });
        });
    }
    // ======contact.html :: end======

    // ======الظهور مع السكرول :: start======
    // العناصر بتطلع لما توصلها، والكروت اللي جنب بعض بتطلع وحدة ورا الثانية
    var items = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && !reduceMotion) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    var siblings = Array.prototype.indexOf.call(entry.target.parentNode.children, entry.target);
                    entry.target.style.transitionDelay = (siblings * 0.1) + 's';
                    entry.target.classList.add('show');
                    observer.unobserve(entry.target);
                    // نرجّع التأخير صفر بعد ما يخلص عشان الـ hover يضل سريع
                    setTimeout(function () { entry.target.style.transitionDelay = ''; }, 1200);
                }
            });
        }, { threshold: 0.15 });
        items.forEach(function (item) { observer.observe(item); });
    } else {
        items.forEach(function (item) { item.classList.add('show'); });
    }
    // ======الظهور مع السكرول :: end======

    // ======شريط التقدّم :: start======
    // يتعبى الشريط لما يوصله السكرول
    var bars = document.querySelectorAll('.track .w2 span');
    function fill(bar) {
        bar.style.width = bar.getAttribute('data-value') + '%';
    }
    if ('IntersectionObserver' in window) {
        var barObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    fill(entry.target);
                    barObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.4 });
        bars.forEach(function (bar) { barObserver.observe(bar); });
    } else {
        bars.forEach(fill);
    }
    // ======شريط التقدّم :: end======

    // ======النشرة البريدية :: start======
    var form = document.getElementById('newsletterForm');
    if (form) {
        var msg = document.getElementById('newsletterMsg');
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var email = form.querySelector('input').value.trim();
            var valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
            msg.className = 'm2 ' + (valid ? 'success' : 'error');
            msg.textContent = valid ? 'Thanks! You are subscribed.' : 'Please enter a valid email address.';
            if (valid) form.reset();
        });
    }
    // ======النشرة البريدية :: end======

    // ======سنة الحقوق :: start======
    document.getElementById('year').textContent = new Date().getFullYear();
    // ======سنة الحقوق :: end======
});
