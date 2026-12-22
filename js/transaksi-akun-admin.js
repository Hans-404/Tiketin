// 5. Interactive Booking Modal Logic
        function openBookingModal(concertId) {
            if (!requireUserLogin()) return;
            const concert = CONCERTS.find(c => c.id === concertId);
            if (!concert) return;

            currentModalConcert = concert;
            currentSelectedTierIndex = 0;
            currentTicketQty = 1;

            document.getElementById('modal-band-index').textContent = concert.index;
            document.getElementById('modal-band-name').textContent = concert.band;
            document.getElementById('modal-tour-title').textContent = concert.tourTitle;
            document.getElementById('modal-date-time').textContent = `${concert.dateDisplay} • ${concert.timeDisplay}`;
            document.getElementById('modal-venue').textContent = concert.venue;
            document.getElementById('modal-setlist').textContent = concert.setlist;

            const statusBadge = document.getElementById('modal-status-badge');
            statusBadge.textContent = concert.quotaLeft;
            statusBadge.className = `font-mono uppercase px-2 py-0.5 rounded border border-charcoal text-xs ${concert.status === 'Hampir Habis' ? 'bg-rust text-cream-bg' : 'bg-cream-deep text-charcoal'}`;

            document.getElementById('modal-ticket-qty').value = 1;
            document.getElementById('buyer-name').value = accountDisplayName();
            document.getElementById('buyer-email').value = accountEmail();
            document.getElementById('buyer-whatsapp').value = '';
            document.getElementById('booking-terms').checked = false;
            document.getElementById('booking-error-msg').classList.add('hidden');

            renderModalTiers();
            updateModalSubtotal();

            document.getElementById('booking-modal').classList.remove('hidden');
        }

        function closeBookingModal() {
            document.getElementById('booking-modal').classList.add('hidden');
        }

        function renderModalTiers() {
            if (!currentModalConcert) return;
            const container = document.getElementById('modal-tier-list');
            container.innerHTML = currentModalConcert.tiers.map((tier, idx) => {
                const isSelected = idx === currentSelectedTierIndex;
                return `
                    <button 
                        type="button"
                        onclick="selectModalTier(${idx})"
                        class="text-left p-3.5 rounded border border-charcoal flat-transition flex flex-col justify-between ${isSelected ? 'bg-charcoal text-cream-bg' : 'bg-cream-surface text-charcoal hover:bg-cream-deep'}"
                    >
                        <div>
                            <div class="flex items-center justify-between gap-2 mb-1">
                                <span class="font-display font-bold text-sm">${tier.name}</span>
                                <span class="font-mono text-[10px] px-1.5 py-0.5 rounded border ${isSelected ? 'border-cream-bg bg-rust text-cream-bg' : 'border-charcoal bg-cream-bg text-charcoal'}">
                                    ${isSelected ? 'DIPILIH' : 'PILIH'}
                                </span>
                            </div>
                            <p class="text-xs ${isSelected ? 'text-cream-deep' : 'text-charcoal-muted'} mb-3 leading-snug">
                                ${tier.desc}
                            </p>
                        </div>
                        <div class="font-mono font-bold text-sm pt-2 border-t ${isSelected ? 'border-cream-bg/30 text-cream-bg' : 'border-cream-border text-rust'}">
                            ${formatIDR(tier.price)}
                        </div>
                    </button>
                `;
            }).join('');
        }

        function selectModalTier(index) {
            currentSelectedTierIndex = index;
            renderModalTiers();
            updateModalSubtotal();
        }

        function adjustTicketQty(delta) {
            const inCart = cartItems.filter(i => i.concertId === currentModalConcert?.id).reduce((n,i) => n + i.qty, 0);
            const remaining = Math.max(0, 4 - countAccountConcertTickets(currentModalConcert?.id) - inCart);
            const nextQty = currentTicketQty + delta;
            if (nextQty < 1 || nextQty > Math.min(4, remaining)) return;
            currentTicketQty = nextQty;
            document.getElementById('modal-ticket-qty').value = currentTicketQty;
            updateModalSubtotal();
        }

        function updateModalSubtotal() {
            if (!currentModalConcert) return;
            const tier = currentModalConcert.tiers[currentSelectedTierIndex];
            const total = tier.price * currentTicketQty;
            document.getElementById('modal-summary-line').textContent = `${currentTicketQty}x ${tier.name} (${currentModalConcert.band}) • Biaya Admin Rp 0`;
            document.getElementById('modal-total-price').textContent = formatIDR(total);
        }

        // Add to Cart Action
        function addSelectedToCart() {
            if (!requireUserLogin() || !currentModalConcert) return;
            const remaining = Math.max(0, 4 - countAccountConcertTickets(currentModalConcert.id) -
                cartItems.filter(i => i.concertId === currentModalConcert.id).reduce((n,i) => n + i.qty, 0));
            if (currentTicketQty > remaining) { showToast('Batas pembelian 4 tiket per akun untuk konser ini.'); return; }
            const tier = currentModalConcert.tiers[currentSelectedTierIndex];
            cartItems.push({
                cartItemId: 'CRT-' + Date.now() + '-' + Math.floor(Math.random() * 100),
                concertId: currentModalConcert.id,
                band: currentModalConcert.band,
                tourTitle: currentModalConcert.tourTitle,
                dateDisplay: `${currentModalConcert.dateDisplay} • ${currentModalConcert.timeDisplay}`,
                venue: currentModalConcert.venue,
                tierName: tier.name,
                unitPrice: tier.price,
                qty: currentTicketQty,
                subtotal: tier.price * currentTicketQty
            });

            updateCartCounters();
            closeBookingModal();
            showToast(`${currentTicketQty}x Tiket ${currentModalConcert.band} ditambahkan ke Tiket Saya.`);
        }

        // Instant Booking Action (Generates Immediate Official Ticket Code)
        function completeInstantBooking() {
            if (!requireUserLogin() || !currentModalConcert) return;
            const nameInput = document.getElementById('buyer-name').value.trim();
            const emailInput = accountEmail();
            const whatsappInput = document.getElementById('buyer-whatsapp').value.trim();
            const errorEl = document.getElementById('booking-error-msg');
            if (!document.getElementById('booking-terms').checked) {
                errorEl.textContent = 'Centang persetujuan syarat dan ketentuan terlebih dahulu.';
                errorEl.classList.remove('hidden');
                return;
            }
            if (!nameInput || !validWhatsApp(whatsappInput)) {
                errorEl.textContent = 'Lengkapi nama dan nomor WhatsApp yang valid (9–15 digit).';
                errorEl.classList.remove('hidden');
                return;
            }
            errorEl.classList.add('hidden');
            const tier = currentModalConcert.tiers[currentSelectedTierIndex];
            const order = {
                concertId: currentModalConcert.id, whatsapp: whatsappInput,
                band: currentModalConcert.band, tourTitle: currentModalConcert.tourTitle,
                dateDisplay: `${currentModalConcert.dateDisplay} • ${currentModalConcert.timeDisplay}`,
                venue: currentModalConcert.venue, tierName: tier.name, qty: currentTicketQty,
                totalPaid: tier.price * currentTicketQty, buyerName: nameInput, buyerEmail: emailInput
            };
            const inCartForConcert = cartItems.filter(i => i.concertId === currentModalConcert.id).reduce((n,i) => n + i.qty, 0);
            if (countAccountConcertTickets(currentModalConcert.id) + inCartForConcert + currentTicketQty > 4) {
                errorEl.textContent = 'Maksimal 4 tiket per akun untuk konser ini, termasuk pesanan yang masih diproses.';
                errorEl.classList.remove('hidden'); return;
            }
            closeBookingModal();
            createPendingPayment([order]);
        }

        function createPendingPayment(tickets) {
            const payment = {
                id: 'PAY-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
                tickets,
                total: tickets.reduce((sum, t) => sum + t.totalPaid, 0),
                expiresAt: Date.now() + 10 * 60 * 1000,
                status: 'pending',
                user: accountEmail()
            };
            pendingPayments.unshift(payment);
            saveTiketinData();
            openPaymentModal(payment.id);
        }

        function openPaymentModal(paymentId) {
            activePaymentId = paymentId;
            const payment = pendingPayments.find(p => p.id === paymentId);
            if (!payment || payment.status !== 'pending') return;
            document.getElementById('payment-total').textContent = formatIDR(payment.total);
            document.getElementById('payment-countdown-box').innerHTML = `
              <div class="font-mono text-xs text-charcoal-muted">BATAS WAKTU PEMBAYARAN</div>
              <div id="payment-countdown" class="font-mono font-bold text-3xl text-rust">10:00</div>
              <p class="text-[11px] text-charcoal-muted mt-1">Jika tidak dibayar dalam 10 menit, transaksi otomatis gagal.</p>
            `;
            document.getElementById('payment-proof-file').value = '';
            document.getElementById('payment-status').textContent = 'MENUNGGU PEMBAYARAN • ' + payment.id;
            const confirmButton = document.getElementById('payment-confirm-btn');
            confirmButton.disabled = false;
            confirmButton.classList.remove('opacity-50', 'hidden');
            const qrBox = document.getElementById('payment-qr');
            qrBox.innerHTML = '';
            const qrPayload = `TIKETIN|${payment.id}|${payment.total}|EXPIRES:${payment.expiresAt}`;
            try {
                if (window.QRCode) {
                    new QRCode(qrBox, {text: qrPayload, width: 180, height: 180, correctLevel: QRCode.CorrectLevel.M});
                } else {
                    qrBox.innerHTML = `<div class="p-3 text-center text-xs text-charcoal-muted">QR tidak dapat dimuat. Kode transaksi:<br><b>${payment.id}</b></div>`;
                }
            } catch (err) {
                console.error('Gagal membuat QR pembayaran:', err);
                qrBox.innerHTML = `<div class="p-3 text-center text-xs text-charcoal-muted">QR tidak dapat dimuat. Kode transaksi:<br><b>${payment.id}</b></div>`;
            }
            document.getElementById('payment-modal').classList.remove('hidden');
            if (paymentTimer) clearInterval(paymentTimer);
            updatePaymentCountdown();
            paymentTimer = setInterval(updatePaymentCountdown, 1000);
        }

        function updatePaymentCountdown() {
            const payment = pendingPayments.find(p => p.id === activePaymentId);
            if (!payment || payment.status !== 'pending') {
                if (paymentTimer) clearInterval(paymentTimer);
                return;
            }
            const remaining = Math.max(0, payment.expiresAt - Date.now());
            const mm = Math.floor(remaining / 60000);
            const ss = Math.floor((remaining % 60000) / 1000);
            document.getElementById('payment-countdown').textContent = String(mm).padStart(2,'0') + ':' + String(ss).padStart(2,'0');
            if (remaining <= 0) {
                payment.status = 'failed';
                document.getElementById('payment-status').textContent = 'PEMBAYARAN GAGAL — WAKTU HABIS';
                document.getElementById('payment-countdown-box').innerHTML = `
                  <div class="font-display font-bold text-2xl text-rust text-center py-2">GAGAL</div>
                `;
                saveTiketinData();
                const btn = document.getElementById('payment-confirm-btn');
                btn.disabled = true;
                btn.classList.add('opacity-50');
                clearInterval(paymentTimer);
                showToast('Transaksi gagal karena melewati batas pembayaran 10 menit.');
            }
        }

        // Konfirmasi ini merupakan simulasi untuk demo; QR belum terhubung ke payment gateway.
        function confirmDemoPayment() {
            const payment = pendingPayments.find(p => p.id === activePaymentId);
            if (!payment || payment.status !== 'pending') return;
            if (Date.now() >= payment.expiresAt) { updatePaymentCountdown(); return; }
            const file = document.getElementById('payment-proof-file').files[0];
            if (!file) { showToast('Unggah bukti pembayaran terlebih dahulu.'); return; }
            if (file.size > 5 * 1024 * 1024) { showToast('Ukuran bukti maksimal 5 MB.'); return; }
            const reader = new FileReader();
            reader.onload = () => {
                payment.proofName = file.name;
                payment.proofData = reader.result;
                payment.status = 'review';
                payment.submittedAt = Date.now();
                payment.user = currentUser?.username || 'user';
                saveTiketinData();
                if (paymentTimer) clearInterval(paymentTimer);
                document.getElementById('payment-status').textContent = 'BUKTI TERKIRIM - MENUNGGU PERSETUJUAN ADMIN';
                document.getElementById('payment-countdown-box').innerHTML = `
                  <div class="font-display font-bold text-2xl text-rust text-center py-2">MENUNGGU</div>
                `;
                document.getElementById('payment-confirm-btn').classList.add('hidden');
                showToast('Bukti pembayaran dikirim. Tiket terbit setelah disetujui admin.');
            };
            reader.readAsDataURL(file);
        }

        function closePaymentModal() {
            document.getElementById('payment-modal').classList.add('hidden');
            if (paymentTimer) clearInterval(paymentTimer);
        }

        function updateCartCounters() {
            const totalCartTickets = cartItems.reduce((sum, item) => sum + item.qty, 0);
            const totalIssued = issuedTickets.length;
            document.getElementById('nav-cart-count').textContent = totalCartTickets + totalIssued;
            document.getElementById('tab-cart-count').textContent = cartItems.length;
            document.getElementById('tab-issued-count').textContent = totalIssued;
        }

        function openCartModal(defaultTab = 'cart') {
            renderWalletViews();
            switchWalletTab(defaultTab);
            document.getElementById('cart-modal').classList.remove('hidden');
        }

        function closeCartModal() {
            document.getElementById('cart-modal').classList.add('hidden');
        }

        function switchWalletTab(tab) {
            const cartView = document.getElementById('wallet-cart-view');
            const issuedView = document.getElementById('wallet-issued-view');
            const btnCart = document.getElementById('tab-btn-cart');
            const btnIssued = document.getElementById('tab-btn-issued');

            if (tab === 'cart') {
                cartView.classList.remove('hidden');
                issuedView.classList.add('hidden');
                btnCart.className = 'flex-1 py-2.5 text-xs font-mono uppercase font-semibold bg-charcoal text-cream-bg flat-transition';
                btnIssued.className = 'flex-1 py-2.5 text-xs font-mono uppercase font-semibold bg-cream-surface text-charcoal flat-transition border-l border-charcoal';
            } else {
                cartView.classList.add('hidden');
                issuedView.classList.remove('hidden');
                btnCart.className = 'flex-1 py-2.5 text-xs font-mono uppercase font-semibold bg-cream-surface text-charcoal flat-transition';
                btnIssued.className = 'flex-1 py-2.5 text-xs font-mono uppercase font-semibold bg-charcoal text-cream-bg flat-transition border-l border-charcoal';
            }
        }

        function renderWalletViews() {
            // Render Cart Items
            const cartContainer = document.getElementById('cart-items-container');
            const checkoutFooter = document.getElementById('cart-checkout-footer');

            if (cartItems.length === 0) {
                cartContainer.innerHTML = `
                    <div class="p-8 bg-cream-surface border border-charcoal rounded text-center">
                        <p class="font-mono text-xs text-charcoal-muted mb-3">KERANJANG TIKET MASIH KOSONG</p>
                        <button onclick="closeCartModal()" class="btn-flat-dark px-4 py-2 rounded font-mono text-xs uppercase">
                            Pilih Konser di Katalog
                        </button>
                    </div>
                `;
                checkoutFooter.classList.add('hidden');
            } else {
                checkoutFooter.classList.remove('hidden');
                let grandTotal = 0;
                cartContainer.innerHTML = cartItems.map(item => {
                    grandTotal += item.subtotal;
                    return `
                        <div class="p-4 bg-cream-surface border border-charcoal rounded flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <div class="font-display font-bold text-lg text-charcoal">${item.band}</div>
                                <div class="font-mono text-xs text-rust">${item.qty}x ${item.tierName} • ${ item.dateDisplay }</div>
                                <div class="text-xs text-charcoal-muted">${item.venue}</div>
                            </div>
                            <div class="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-cream-border">
                                <div class="font-mono font-bold text-sm text-charcoal">${formatIDR(item.subtotal)}</div>
                                <button onclick="removeCartItem('${item.cartItemId}')" class="px-2.5 py-1 bg-cream-bg border border-charcoal rounded font-mono text-xs hover:bg-rust hover:text-cream-bg flat-transition">
                                    Hapus
                                </button>
                            </div>
                        </div>
                    `;
                }).join('');
                document.getElementById('cart-grand-total').textContent = formatIDR(grandTotal);
            }

            // Render Issued E-Tickets
            const issuedContainer = document.getElementById('issued-tickets-container');
            const myIssuedTickets = currentUser?.role === 'user'
                ? issuedTickets.filter(t => (t.buyerEmail || '').trim().toLowerCase() === accountEmail())
                : [];
            issuedContainer.innerHTML = myIssuedTickets.length ? myIssuedTickets.map(t => `
                <div class="bg-cream-surface border border-charcoal rounded overflow-hidden">
                    <div class="bg-charcoal text-cream-bg px-4 py-2.5 flex items-center justify-between font-mono text-xs">
                        <span>E-TICKET RESMI // ${t.code}</span>
                        <span class="px-2 py-0.5 bg-rust text-cream-bg rounded">AKTIF & TERVERIFIKASI</span>
                    </div>
                    <div class="p-4 space-y-3">
                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                                <h4 class="font-display font-bold text-xl text-charcoal">${t.band}</h4>
                                <p class="text-xs text-charcoal-muted">${t.tourTitle}</p>
                            </div>
                            <div class="font-mono text-xs sm:text-right">
                                <div class="font-bold text-charcoal">${t.qty}x ${t.tierName}</div>
                                <div class="text-rust font-semibold">${formatIDR(t.totalPaid)}</div>
                            </div>
                        </div>
                        <div class="ticket-divider pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                            <div>
                                <span class="text-charcoal-muted block">WAKTU & VENUE:</span>
                                <span class="text-charcoal">${t.dateDisplay}</span><br>
                                <span class="text-charcoal">${t.venue}</span>
                            </div>
                            <div>
                                <span class="text-charcoal-muted block">PEMEGANG TIKET:</span>
                                <span class="text-charcoal font-semibold">${t.buyerName}</span><br>
                                <span class="text-charcoal-muted">${t.buyerEmail}</span>
                            </div>
                        </div>
                        <div class="pt-2 flex items-center justify-between">
                            <span class="font-mono text-[11px] text-charcoal-muted">Diterbitkan: ${t.issuedAt}</span>
                            <div class="flex gap-2"><button onclick="copyTicketCode('${t.code}')" class="btn-flat-outline px-3 py-1 rounded font-mono text-xs">Salin Kode</button><button onclick="printConcertTicket('${t.code}')" class="btn-flat-rust px-3 py-1 rounded font-mono text-xs">Cetak Tiket</button></div>
                        </div>
                    </div>
                </div>
            `).join('') : '<p class="text-sm text-charcoal-muted p-4">Belum ada e-ticket untuk akun ini.</p>';
        }

        function saveTiketinData() {
            localStorage.setItem('tiketinPayments', JSON.stringify(pendingPayments));
            localStorage.setItem('tiketinIssuedTickets', JSON.stringify(issuedTickets));
        }

        function requireUserLogin() {
            if (!currentUser || currentUser.role !== 'user') { showToast('Silakan login sebagai user untuk memesan tiket.'); openAuthModal(); return false; }
            return true;
        }
        function openAuthModal(){ document.getElementById('auth-modal').classList.remove('hidden'); }
        function closeAuthModal(){ document.getElementById('auth-modal').classList.add('hidden'); }
        function registerAccount(){
            const email=document.getElementById('auth-email').value.trim().toLowerCase(); const password=document.getElementById('auth-password').value;
            if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<4){showToast('Masukkan email valid dan password minimal 4 karakter.');return;}
            if(email==='admin@tiketin.id'){showToast('Email tersebut khusus akun admin.');return;}
            const users=JSON.parse(localStorage.getItem('tiketinUsers')||'[]');
            if(users.some(u=>(u.email||u.username||'').toLowerCase()===email)){showToast('Email sudah terdaftar.');return;}
            users.push({email,password,username:email,role:'user'});localStorage.setItem('tiketinUsers',JSON.stringify(users));
            currentUser={email,username:email,role:'user'};sessionStorage.setItem('tiketinCurrentUser',JSON.stringify(currentUser));updateAuthUI();closeAuthModal();showToast('Pendaftaran berhasil. Anda sudah login.');
        }
        function loginAccount(){
            const email=document.getElementById('auth-email').value.trim().toLowerCase(); const password=document.getElementById('auth-password').value; let account=null;
            if(email==='admin@tiketin.id'&&password==='admin123')account={email,username:email,role:'admin'};
            else account=JSON.parse(localStorage.getItem('tiketinUsers')||'[]').find(u=>(u.email||u.username||'').toLowerCase()===email&&u.password===password);
            if(!account){showToast('Email atau password salah.');return;}
            currentUser={email:account.email||account.username,username:account.email||account.username,role:account.role};sessionStorage.setItem('tiketinCurrentUser',JSON.stringify(currentUser));updateAuthUI();closeAuthModal();showToast('Login berhasil sebagai '+account.role+'.');
        }
        function logoutAccount(){currentUser=null;sessionStorage.removeItem('tiketinCurrentUser');updateAuthUI();showToast('Anda telah logout.');}
        function updateAuthUI(){
            const logged=!!currentUser,isUser=currentUser?.role==='user',isAdmin=currentUser?.role==='admin';
            const tickets=document.getElementById('nav-tickets-btn');tickets.classList.toggle('hidden',!isUser);tickets.classList.toggle('flex',isUser);
            document.getElementById('nav-auth-btn').classList.toggle('hidden',logged);
            document.getElementById('nav-admin-btn').classList.toggle('hidden',!isAdmin);
            document.getElementById('nav-logout-btn').classList.toggle('hidden',!logged);
            document.getElementById('menu-account-label').textContent=logged?('LOGIN: '+currentUser.email):'AKUN BELUM LOGIN';
            document.getElementById('menu-auth-btn').classList.toggle('hidden',logged);
            document.getElementById('menu-logout-btn').classList.toggle('hidden',!logged);
            document.getElementById('menu-admin-btn').classList.toggle('hidden',!isAdmin);
            document.getElementById('menu-tickets-btn').classList.toggle('hidden',!isUser);
            const info=document.getElementById('checkout-account-info');if(info)info.textContent=isUser?'Email pemesan otomatis mengikuti akun yang sedang login.':'Login sebagai user untuk melanjutkan pembelian.';
            if (isUser) syncBuyerAccountFields();
        }
        function openAdminPanel(){if(currentUser?.role!=='admin'){showToast('Akses khusus admin.');return;} renderAdminPayments();document.getElementById('admin-modal').classList.remove('hidden');}
        function closeAdminPanel(){document.getElementById('admin-modal').classList.add('hidden');}
        function renderAdminPayments(){
            const box=document.getElementById('admin-payment-list'); const items=pendingPayments.filter(p=>p.status==='review');
            if(!items.length){box.innerHTML='<p class="text-sm text-charcoal-muted">Belum ada bukti pembayaran yang menunggu verifikasi.</p>';return;}
            box.innerHTML=items.map(p=>`<div class="border border-charcoal rounded p-4 space-y-3"><div class="flex justify-between gap-2"><b class="font-display">${p.id}</b><span class="text-xs font-mono text-rust">MENUNGGU VERIFIKASI</span></div><p class="text-sm">Pemesan: ${p.tickets[0]?.buyerName||p.user} · ${p.tickets[0]?.buyerEmail||''}<br>Total: <b>${formatIDR(p.total)}</b><br>File: ${p.proofName||'Bukti pembayaran'}</p>${p.proofData?.startsWith('data:image')?`<img src="${p.proofData}" class="max-h-64 max-w-full border border-charcoal rounded object-contain" alt="Bukti pembayaran">`:p.proofData?`<a download="${p.proofName}" href="${p.proofData}" class="underline text-sm">Lihat / Unduh bukti PDF</a>`:''}<div class="flex gap-2"><button onclick="approvePayment('${p.id}')" class="btn-flat-rust px-4 py-2 rounded text-xs font-bold">Setujui & Terbitkan Tiket</button><button onclick="rejectPayment('${p.id}')" class="btn-flat-outline px-4 py-2 rounded text-xs font-bold">Tolak</button></div></div>`).join('');
        }
        function approvePayment(id){
            const p=pendingPayments.find(x=>x.id===id&&x.status==='review');if(!p)return;
            p.status='approved'; p.tickets.forEach(t=>{for(let i=0;i<t.qty;i++) issuedTickets.unshift({...t,qty:1,code:'TKT-'+Date.now().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(2,6).toUpperCase(),issuedAt:new Date().toLocaleDateString('id-ID'),bookingCode:p.id});});
            saveTiketinData();updateCartCounters();renderWalletViews();renderAdminPayments();showToast('Pembayaran disetujui dan tiket diterbitkan.');
        }
        function rejectPayment(id){const p=pendingPayments.find(x=>x.id===id);if(!p)return;p.status='rejected';saveTiketinData();renderAdminPayments();showToast('Bukti pembayaran ditolak. Pemesan perlu melakukan pemesanan ulang.');}
        function printConcertTicket(code){
            const t=issuedTickets.find(x=>x.code===code);if(!t)return;
            const w=window.open('','_blank','width=700,height=850');if(!w){showToast('Izinkan pop-up untuk mencetak tiket.');return;}
            w.document.write(`<!doctype html><html><head><title>E-Ticket ${t.code}</title><script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script><style>body{font-family:Arial,sans-serif;background:#f7f4ed;color:#191817;padding:28px}.ticket{max-width:560px;margin:auto;background:white;border:1px solid #222;border-radius:16px;padding:26px}.top{display:flex;justify-content:space-between;font-weight:bold;color:#b52e59}.band{background:#c51f55;color:white;text-align:center;padding:14px;font-size:22px;font-weight:bold;margin:22px 0}.muted{color:#666;font-size:12px}.code{text-align:center;font-weight:bold;letter-spacing:1px;margin:18px}.qr{display:flex;justify-content:center;margin:16px}.row{border-top:1px solid #ddd;padding:14px 0;line-height:1.6}.print{text-align:center;margin:20px}@media print{.print{display:none}body{padding:0}}</style></head><body><div class="ticket"><div class="top"><span>E-TICKET ${t.qty>1?'':'RESMI'}</span><span>${t.code}</span></div><div class="band">${t.tierName}</div><h1>${t.band}</h1><p>${t.tourTitle}</p><div class="code">${t.code}</div><div id="qr" class="qr"></div><div class="row"><b>Lokasi Konser</b><br>${t.venue}</div><div class="row"><b>Tanggal & Waktu</b><br>${t.dateDisplay}</div><div class="row"><b>Pemegang Tiket</b><br>${t.buyerName} · ${t.buyerEmail}</div><div class="row"><b>Kode Booking / Resi</b><br>${t.bookingCode||t.code}<br><b>Kategori</b>: ${t.tierName}</div><p class="muted">Tunjukkan QR code ini saat pemeriksaan masuk. Tiket hanya berlaku sesuai data konser.</p></div><div class="print"><button onclick="window.print()">Cetak Tiket</button></div><script>new QRCode(document.getElementById('qr'),{text:${JSON.stringify(t.code)},width:190,height:190});<\/script></body></html>`);
            w.document.close();
        }

        function removeCartItem(cartItemId) {
            cartItems = cartItems.filter(i => i.cartItemId !== cartItemId);
            updateCartCounters();
            renderWalletViews();
        }

        function checkoutAllCart() {
            if (!requireUserLogin()) return;
            if (cartItems.length === 0) return;
            const buyerEmail = accountEmail();
            const buyerName = document.getElementById('cart-buyer-name').value.trim();
            const whatsapp = document.getElementById('cart-buyer-whatsapp').value.trim();
            if (!document.getElementById('cart-checkout-terms').checked) { showToast('Setujui syarat dan ketentuan terlebih dahulu.'); return; }
            if (!buyerName || !validWhatsApp(whatsapp)) { showToast('Lengkapi nama dan nomor WhatsApp yang valid.'); return; }
            const byConcert = {};
            cartItems.forEach(i => byConcert[i.concertId] = (byConcert[i.concertId] || 0) + i.qty);
            for (const [id, qty] of Object.entries(byConcert)) {
                if (countAccountConcertTickets(id) + qty > 4) { showToast('Maksimal 4 tiket per akun untuk setiap konser.'); return; }
            }
            const orders = cartItems.map(item => ({
                concertId: item.concertId, whatsapp,
                band: item.band, tourTitle: item.tourTitle, dateDisplay: item.dateDisplay,
                venue: item.venue, tierName: item.tierName, qty: item.qty,
                totalPaid: item.subtotal, buyerName, buyerEmail
            }));
            cartItems = [];
            updateCartCounters();
            renderWalletViews();
            createPendingPayment(orders);
        }

        function copyTicketCode(code) {
            const tempInput = document.createElement('input');
            tempInput.value = code;
            document.body.appendChild(tempInput);
            tempInput.select();
            document.execCommand('copy');
            document.body.removeChild(tempInput);
            showToast(`Kode tiket ${code} berhasil disalin ke clipboard.`);
        }

        // 7. Order Lookup Verification Modal
        function openOrderLookupModal() {
            verifyTicketCode();
            document.getElementById('lookup-modal').classList.remove('hidden');
        }

        function closeOrderLookupModal() {
            document.getElementById('lookup-modal').classList.add('hidden');
        }

        function verifyTicketCode() {
            const codeQuery = document.getElementById('lookup-code-input').value.trim().toUpperCase();
            const resultBox = document.getElementById('lookup-result-box');
            const found = issuedTickets.find(t => t.code.toUpperCase() === codeQuery);

            if (found) {
                resultBox.innerHTML = `
                    <div class="flex items-center justify-between border-b border-charcoal pb-2">
                        <span class="font-mono font-bold text-charcoal">${found.code}</span>
                        <span class="px-2 py-0.5 bg-charcoal text-cream-bg font-mono text-[10px] rounded">TIKET VALID & RESMI</span>
                    </div>
                    <div class="pt-1 space-y-1">
                        <div><strong>Konser:</strong> ${found.band} (${found.tourTitle})</div>
                        <div><strong>Kategori:</strong> ${found.qty}x ${found.tierName}</div>
                        <div><strong>Jadwal:</strong> ${found.dateDisplay}</div>
                        <div><strong>Lokasi:</strong> ${found.venue}</div>
                        <div><strong>Pemegang:</strong> ${found.buyerName} (${found.buyerEmail})</div>
                    </div>
                `;
            } else {
                resultBox.innerHTML = `
                    <div class="font-mono text-rust font-semibold">KODE TIDAK DITEMUKAN</div>
                    <p class="text-charcoal-muted">Pastikan kode berformat TKT-2026-XXXX. Coba masukkan <strong>TKT-2026-DEMO</strong> untuk contoh verifikasi.</p>
                `;
            }
        }

        // 8. Mobile Menu & Newsletter
        function toggleMobileMenu() {
            const menu = document.getElementById('mobile-menu');
            menu.classList.toggle('hidden');
        }

        function handleNewsletterSubmit(e) {
            e.preventDefault();
            const emailInput = document.getElementById('newsletter-email');
            const feedback = document.getElementById('newsletter-feedback');
            feedback.textContent = `Terdaftar: ${emailInput.value}. Kami akan mengirimkan jadwal presale berikutnya.`;
            feedback.classList.remove('hidden');
            emailInput.value = '';
        }

        // Close modals on Escape key
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeBookingModal();
                closeCartModal();
                closeOrderLookupModal();
                closePaymentModal();
            }
        });

        // Initialize Page on Load
        (function initializeTiketinPage() {
            renderHeroSection();
            renderConcertGrid();
            updateCartCounters();
            updateAuthUI();
        })();
