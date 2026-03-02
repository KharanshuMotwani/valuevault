document.addEventListener('DOMContentLoaded', async () => {
    // ---- Shopify Integration Configuration ----
    // 🛍️ INSTRUCTIONS: Replace these with your actual Shopify Store credentials
    // 1. Go to Shopify Admin > Settings > Apps and sales channels > Develop apps
    // 2. Create an app, enable Storefront API access, and get the access token.
    const shopifyConfig = {
        domain: 'your-store-name.myshopify.com',
        storefrontAccessToken: 'your-storefront-access-token'
    };

    let shopifyClient = null;
    let shopifyCheckoutId = null;
    let fallbackMode = true;

    // ---- Mock Product Data (Fallback) ----
    let products = [
        {
            id: 1,
            title: 'Premium Noise-Cancelling Headphones',
            category: 'Electronics',
            price: 129.99,
            comparePrice: 199.99,
            image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=800',
            rating: 4.8,
            reviews: 1248,
            badge: 'Best Seller'
        },
        {
            id: 2,
            title: 'Smart Fitness Tracker Pro',
            category: 'Electronics',
            price: 49.99,
            comparePrice: 79.99,
            image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?auto=format&fit=crop&q=80&w=800',
            rating: 4.6,
            reviews: 890,
            badge: 'Trending'
        },
        {
            id: 3,
            title: 'Minimalist Ceramic Vase',
            category: 'Home Decor',
            price: 34.50,
            comparePrice: 45.00,
            image: 'https://images.unsplash.com/photo-1578500494198-246f612b3b3e?auto=format&fit=crop&q=80&w=800',
            rating: 4.9,
            reviews: 215,
            badge: ''
        },
        {
            id: 4,
            title: 'Men\'s Casual Oxford Shirt',
            category: 'Fashion',
            price: 29.99,
            comparePrice: 55.00,
            image: 'https://images.unsplash.com/photo-1596755094514-f87e32f85e98?auto=format&fit=crop&q=80&w=800',
            rating: 4.5,
            reviews: 432,
            badge: 'Sale'
        },
        {
            id: 5,
            title: 'Organic Vitamin C Serum',
            category: 'Beauty',
            price: 24.99,
            comparePrice: 35.00,
            image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=800',
            rating: 4.7,
            reviews: 1560,
            badge: ''
        },
        {
            id: 6,
            title: 'Ultra-Soft Throw Blanket',
            category: 'Home Decor',
            price: 39.99,
            comparePrice: 60.00,
            image: 'https://images.unsplash.com/photo-1580828369019-223454b5f134?auto=format&fit=crop&q=80&w=800',
            rating: 4.8,
            reviews: 875,
            badge: 'New'
        },
        {
            id: 7,
            title: 'Professional Blender 1200W',
            category: 'Home Decor',
            price: 89.99,
            comparePrice: 120.00,
            image: 'https://images.unsplash.com/photo-1585237432811-155d045bfd73?auto=format&fit=crop&q=80&w=800',
            rating: 4.4,
            reviews: 340,
            badge: ''
        },
        {
            id: 8,
            title: 'Wireless Gaming Mouse',
            category: 'Electronics',
            price: 59.99,
            comparePrice: 85.00,
            image: 'https://images.unsplash.com/photo-1527814050087-1be6621217c4?auto=format&fit=crop&q=80&w=800',
            rating: 4.7,
            reviews: 620,
            badge: 'Gamer Choice'
        }
    ];

    // ---- Attempt Shopify Connection ----
    try {
        if (typeof ShopifyBuy !== 'undefined' && shopifyConfig.domain !== 'your-store-name.myshopify.com') {
            shopifyClient = ShopifyBuy.buildClient(shopifyConfig);

            console.log("Fetching products from Shopify...");
            const shopifyProducts = await shopifyClient.product.fetchAll();

            if (shopifyProducts && shopifyProducts.length > 0) {
                fallbackMode = false;

                // Create a checkout session
                const checkout = await shopifyClient.checkout.create();
                shopifyCheckoutId = checkout.id;

                // Map Shopify products to match our UI format
                products = shopifyProducts.map((p, index) => {
                    const variant = p.variants[0];
                    return {
                        id: p.id,
                        shopifyVariantId: variant.id,
                        title: p.title,
                        category: p.productType || 'Catalog',
                        price: parseFloat(variant.price.amount),
                        comparePrice: variant.compareAtPrice ? parseFloat(variant.compareAtPrice.amount) : parseFloat(variant.price.amount) * 1.3,
                        image: p.images.length > 0 ? p.images[0].src : 'https://via.placeholder.com/800',
                        descriptionHtml: p.descriptionHtml,
                        rating: 4.8,
                        reviews: Math.floor(Math.random() * 500) + 50,
                        badge: index === 0 ? 'Best Seller' : ''
                    };
                });
                console.log("Successfully loaded Shopify products!");
            }
        } else {
            console.log("Using Mock Data. To use real products, update shopifyConfig with your domain and token.");
        }
    } catch (error) {
        console.error("Shopify Connection Error, using fallback mock data:", error);
    }

    // ---- App State ----
    let currentView = 'home';
    let currentProductId = products[0].id;
    let cartCount = 0;

    const appContent = document.getElementById('app-content');
    const homeTemplate = document.getElementById('view-home');
    const productTemplate = document.getElementById('view-product');

    // ---- DOM Elements ----
    const navHome = document.getElementById('nav-home');
    const logoLink = document.getElementById('logo-link');
    const cartCountEl = document.querySelector('.cart-count');

    // ---- Search Functionality ----
    const searchInput = document.getElementById('global-search');
    const searchSuggestions = document.getElementById('search-suggestions');
    const searchForm = document.getElementById('search-form');

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        searchSuggestions.innerHTML = '';
        console.log("Searching for:", query);

        if (query.length < 2) {
            searchSuggestions.style.display = 'none';
            return;
        }

        const matches = products.filter(p =>
            p.title.toLowerCase().includes(query) ||
            p.category.toLowerCase().includes(query)
        ).slice(0, 5); // Limit matches

        if (matches.length > 0) {
            matches.forEach(match => {
                const div = document.createElement('div');
                div.className = 'suggestion-item';
                div.innerHTML = `
                    <img src="${match.image}" alt="${match.title}" width="40" height="40" style="object-fit:cover; border-radius:4px;">
                    <div>
                        <div style="font-weight:600; font-size: 0.9rem; color: var(--primary-color)">${match.title}</div>
                        <div style="font-size:0.75rem; color: var(--text-light)">in ${match.category}</div>
                    </div>
                `;
                div.addEventListener('click', () => {
                    searchInput.value = '';
                    searchSuggestions.style.display = 'none';
                    navigateToProduct(match.id);
                });
                searchSuggestions.appendChild(div);
            });
            searchSuggestions.style.display = 'block';
        } else {
            searchSuggestions.innerHTML = '<div class="suggestion-item" style="color:var(--text-light)">No products found...</div>';
            searchSuggestions.style.display = 'block';
        }
    });

    // Close search suggestions on outside click
    document.addEventListener('click', (e) => {
        if (!searchForm.contains(e.target)) {
            searchSuggestions.style.display = 'none';
        }
    });

    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        searchSuggestions.style.display = 'none';
        alert(`Simulating Global Search for: ${searchInput.value}`);
    });

    // ---- Routing Logic ----
    function renderView() {
        appContent.innerHTML = '';
        window.scrollTo(0, 0);

        if (currentView === 'home') {
            appContent.appendChild(homeTemplate.content.cloneNode(true));
            initHomeView();
            navHome.classList.add('active');
        } else if (currentView === 'product') {
            appContent.appendChild(productTemplate.content.cloneNode(true));
            initProductView(currentProductId);
            navHome.classList.remove('active');
        }
    }

    function navigateToHome(e) {
        if (e) e.preventDefault();
        currentView = 'home';
        renderView();
    }

    function navigateToProduct(id) {
        currentProductId = id;
        currentView = 'product';
        renderView();
    }

    // Bind Nav
    navHome.addEventListener('click', navigateToHome);
    logoLink.addEventListener('click', navigateToHome);

    // ---- Home View Logic ----
    function initHomeView() {
        const grid = document.getElementById('trending-products');
        grid.innerHTML = '';

        products.forEach(product => {
            const card = document.createElement('div');
            card.className = 'product-card';

            let badgeHtml = '';
            if (product.badge) {
                badgeHtml = `<span class="product-badge">${product.badge}</span>`;
            }

            // Calculate star rating UI
            let stars = '★'.repeat(Math.round(product.rating)) + '☆'.repeat(5 - Math.round(product.rating));

            card.innerHTML = `
                ${badgeHtml}
                <img src="${product.image}" alt="${product.title}" class="product-img" loading="lazy">
                <div class="product-info">
                    <span class="product-category">${product.category}</span>
                    <a href="#" class="product-title-link">${product.title}</a>
                    <div class="product-rating-grid">
                        ${stars} <span style="color:var(--text-light); font-size:0.8rem">(${product.reviews})</span>
                    </div>
                    <div class="product-price-row">
                        <div class="price-box">
                            <span class="price-old">$${product.comparePrice.toFixed(2)}</span>
                            <span class="price-current">$${product.price.toFixed(2)}</span>
                        </div>
                        <button class="add-cart-btn" title="Add to Cart">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                        </button>
                    </div>
                </div>
            `;

            // Bind click events
            const img = card.querySelector('.product-img');
            const titleLnk = card.querySelector('.product-title-link');
            const addBtn = card.querySelector('.add-cart-btn');

            const goProduct = (e) => {
                e.preventDefault();
                navigateToProduct(product.id);
            };

            img.addEventListener('click', goProduct);
            titleLnk.addEventListener('click', goProduct);

            addBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                updateCart(1);
            });

            grid.appendChild(card);
        });

        // Setup simple smooth scroll for Hero Button
        const heroBtn = document.querySelector('.hero-banner .btn');
        if (heroBtn) {
            heroBtn.addEventListener('click', () => {
                document.querySelector('.category-section').scrollIntoView({ behavior: 'smooth' });
            });
        }
    }

    // ---- Product View Logic ----
    function initProductView(id) {
        const product = products.find(p => p.id === id) || products[0];

        // Basic Info Update
        document.getElementById('breadcrumb-category').textContent = product.category;
        document.getElementById('breadcrumb-current').textContent = product.title;
        document.getElementById('product-title').textContent = product.title;

        document.getElementById('current-price').textContent = `$${product.price.toFixed(2)}`;
        document.getElementById('original-price').textContent = `$${product.comparePrice.toFixed(2)}`;

        // Calculate Discount
        const discountPercentage = Math.round((1 - (product.price / product.comparePrice)) * 100);
        document.getElementById('discount-badge').textContent = `Save ${discountPercentage}%`;

        // Images setup
        const mainImage = document.getElementById('main-product-image');
        mainImage.src = product.image;

        // Mock Thumbnails (in reality these would be from product data)
        const mockThumbs = [
            product.image,
            product.image.replace('w=800', 'w=800&q=50'),
            product.image.replace('w=800', 'w=800&q=30') // Slight variations just for visual mock
        ];

        const thumbList = document.getElementById('thumbnail-list');
        thumbList.innerHTML = '';
        mockThumbs.forEach((imgSrc, index) => {
            const thumb = document.createElement('img');
            thumb.src = imgSrc;
            thumb.className = `thumbnail-item ${index === 0 ? 'active' : ''}`;
            thumb.addEventListener('click', () => {
                document.querySelectorAll('.thumbnail-item').forEach(t => t.classList.remove('active'));
                thumb.classList.add('active');
                mainImage.src = imgSrc;
            });
            thumbList.appendChild(thumb);
        });

        // FBT Images setup
        const fbt1 = document.getElementById('fbt-img-1');
        const fbt2 = document.getElementById('fbt-img-2');
        const fbt3 = document.getElementById('fbt-img-3');
        if (fbt1) fbt1.src = product.image;
        if (fbt2) fbt2.src = 'https://images.unsplash.com/photo-1617415496459-9dcc3ea0e599?auto=format&fit=crop&q=80&w=200'; // Hard case
        if (fbt3) fbt3.src = 'https://images.unsplash.com/photo-1628102491629-778571d893a3?auto=format&fit=crop&q=80&w=200'; // Stand

        // Tiered Pricing Initialization
        setupTieredPricing(product.price);

        // Variants Interaction
        const colorBtns = document.querySelectorAll('.color-btn');
        const selectedColorText = document.getElementById('selected-color');
        colorBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                colorBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedColorText.textContent = btn.dataset.color;
            });
        });

        // Quantity Selector
        const qtyInput = document.getElementById('qty-input');
        const qtyMinus = document.getElementById('qty-minus');
        const qtyPlus = document.getElementById('qty-plus');

        qtyMinus.addEventListener('click', () => {
            let val = parseInt(qtyInput.value);
            if (val > 1) {
                qtyInput.value = val - 1;
                updateTierSelection(qtyInput.value);
            }
        });

        qtyPlus.addEventListener('click', () => {
            let val = parseInt(qtyInput.value);
            if (val < 99) {
                qtyInput.value = val + 1;
                updateTierSelection(qtyInput.value);
            }
        });

        qtyInput.addEventListener('change', () => {
            let val = parseInt(qtyInput.value);
            if (isNaN(val) || val < 1) qtyInput.value = 1;
            if (val > 99) qtyInput.value = 99;
            updateTierSelection(qtyInput.value);
        });

        // Add to cart buttons
        const addBtn = document.getElementById('add-to-cart-btn');
        const buyBtn = document.querySelector('.buy-now-btn');

        const handleAddToCart = async (qty, goToCheckout = false) => {
            if (!fallbackMode && shopifyClient && shopifyCheckoutId) {
                try {
                    addBtn.textContent = 'Adding...';
                    const lineItemsToAdd = [{
                        variantId: product.shopifyVariantId,
                        quantity: qty,
                    }];

                    // Add item to Shopify Checkout
                    const checkout = await shopifyClient.checkout.addLineItems(shopifyCheckoutId, lineItemsToAdd);

                    updateCart(qty);
                    showAddToCartAnimation(addBtn);

                    if (goToCheckout) {
                        // Redirect to the secure Shopify checkout URL
                        window.location.href = checkout.webUrl;
                    }
                } catch (e) {
                    console.error("Error adding to Shopify cart", e);
                    alert("Failed to add to cart.");
                }
            } else {
                // Fallback / Mock behavior
                updateCart(qty);
                showAddToCartAnimation(addBtn);
                if (goToCheckout) {
                    alert('Shopify SDK not configured. Simulating redirect to checkout...');
                }
            }
        };

        addBtn.addEventListener('click', () => {
            const qty = parseInt(qtyInput.value);
            handleAddToCart(qty, false);
        });

        buyBtn.addEventListener('click', () => {
            const qty = parseInt(qtyInput.value);
            // Buy Now should add and immediately redirect
            handleAddToCart(qty, true);
        });
    }

    // ---- Helper Functions ----
    function setupTieredPricing(basePrice) {
        const tiers = document.querySelectorAll('.tier-item');
        if (!tiers.length) return;

        // Set mock prices based on base price
        tiers[0].querySelector('.tier-price').textContent = `$${basePrice.toFixed(2)}/ea`;
        tiers[1].querySelector('.tier-price').textContent = `$${(basePrice * 0.9).toFixed(2)}/ea`;
        tiers[2].querySelector('.tier-price').textContent = `$${(basePrice * 0.82).toFixed(2)}/ea`;

        tiers.forEach(tier => {
            tier.addEventListener('click', () => {
                const qty = parseInt(tier.dataset.qty);
                document.getElementById('qty-input').value = qty === 3 ? 3 : qty;

                tiers.forEach(t => t.classList.remove('active'));
                tier.classList.add('active');

                // Update main price display to show selected tier price
                let numStr = tier.querySelector('.tier-price').textContent.replace('/ea', '').replace('$', '');
                document.getElementById('current-price').textContent = `$${numStr}`;
            });
        });
    }

    function updateTierSelection(qty) {
        qty = parseInt(qty);
        const tiers = document.querySelectorAll('.tier-item');
        if (!tiers.length) return;

        tiers.forEach(t => t.classList.remove('active'));

        let targetTier = null;
        if (qty === 1) targetTier = tiers[0];
        else if (qty === 2) targetTier = tiers[1];
        else if (qty >= 3) targetTier = tiers[2];

        if (targetTier) {
            targetTier.classList.add('active');
            let numStr = targetTier.querySelector('.tier-price').textContent.replace('/ea', '').replace('$', '');
            document.getElementById('current-price').textContent = `$${numStr}`;
        }
    }

    function updateCart(amount) {
        cartCount += amount;
        cartCountEl.textContent = cartCount;

        // Bounce animation on cart icon
        cartCountEl.style.transform = 'scale(1.5)';
        cartCountEl.style.transition = 'transform 0.2s';
        setTimeout(() => {
            cartCountEl.style.transform = 'scale(1)';
        }, 200);
    }

    function showAddToCartAnimation(btn) {
        const originalText = btn.textContent;
        btn.textContent = '✓ Added!';
        btn.style.backgroundColor = 'var(--success-color)';
        btn.style.color = 'var(--white)';

        setTimeout(() => {
            btn.textContent = originalText;
            btn.style.backgroundColor = '';
            btn.style.color = '';
        }, 2000);
    }

    // Initial Render
    renderView();
});
