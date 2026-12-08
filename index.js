let allProducts = [];
let cart = [];
let productPage = 0;
let displayedProducts = [];
const maxProductPages = 3;
const productsGrid = document.getElementById('products-grid');
const cartItemsList = document.getElementById('cart-items');
const previousPageButton = document.getElementById('page-previous');
const nextPageButton = document.getElementById('page-next');
const pageStatus = document.getElementById('page-status');
const totalQtyEl = document.getElementById('total-qty');
const totalPriceEl = document.getElementById('total-price');
const categoryFilter = document.getElementById('category');
const sortFilter = document.getElementById('sort');
const searchInput = document.getElementById('search');
const minPriceInput = document.getElementById('min-price');
const maxPriceInput = document.getElementById('max-price');
const applyFiltersButton = document.getElementById('apply-filters');
const productDialog = document.getElementById('product-dialog');
const dialogImage = document.getElementById('dialog-image');
const dialogTitle = document.getElementById('dialog-title');
const dialogPrice = document.getElementById('dialog-price');
const dialogCategory = document.getElementById('dialog-category');
const dialogRating = document.getElementById('dialog-rating');
const dialogDescription = document.getElementById('dialog-description');
const PRICE_STEP = 1;
let lastChangedPriceInput = null;

function updatePriceInputLimits() {
    const minValue = minPriceInput.value === '' ? null : Number(minPriceInput.value);
    const maxValue = maxPriceInput.value === '' ? null : Number(maxPriceInput.value);

    maxPriceInput.min = minValue !== null
        ? String(minValue + PRICE_STEP)
        : '0';

    if (maxValue !== null) {
        minPriceInput.max = String(maxValue - PRICE_STEP);
    } else {
        minPriceInput.removeAttribute('max');
    }
}

function validatePriceRange() {
    const minValue = minPriceInput.value === '' ? null : Number(minPriceInput.value);
    const maxValue = maxPriceInput.value === '' ? null : Number(maxPriceInput.value);

    minPriceInput.setCustomValidity('');
    maxPriceInput.setCustomValidity('');

    if (
        minValue !== null &&
        maxValue !== null &&
        maxValue < minValue + PRICE_STEP
    ) {
        const invalidInput = lastChangedPriceInput || maxPriceInput;

        if (invalidInput === minPriceInput) {
            minPriceInput.setCustomValidity(`Min Price must be less than ${maxValue}.`);
        } else {
            maxPriceInput.setCustomValidity(`Max Price must be greater than ${minValue}.`);
        }

        invalidInput.reportValidity();
        return false;
    }

    return true;
}

async function loadProducts() {
    // The public demo API is behind bot protection, so it can refuse a normal
    // browser. Fall back to the bundled sample data instead of showing an error.
    try {
        const response = await fetch('https://fakestoreapi.com/products');
        if (!response.ok) {
            throw new Error(`Failed to load products: ${response.status}`);
        }
        return await response.json();
    } catch (apiError) {
        console.warn('Falling back to bundled sample products:', apiError);
        const local = await fetch('products.json');
        if (!local.ok) {
            throw new Error(`Failed to load sample products: ${local.status}`);
        }
        return await local.json();
    }
}

async function fetchProducts() {
    try {
        allProducts = await loadProducts();
        renderCategories([...new Set(allProducts.map(product => product.category))]);
        renderProducts(allProducts);
    } catch (error) {
        console.error('Error fetching products:', error);
        productsGrid.textContent = 'Error loading products.';
    }
}
function renderCategories(categories) {
    categoryFilter.replaceChildren(new Option('All Categories', 'all'));
    categories.forEach(categoryName => {
        categoryFilter.appendChild(new Option(categoryName, categoryName));
    });
}
function getProductPageCount() {
    const productPageSize = Math.max(1, Math.ceil(allProducts.length / maxProductPages));
    return Math.max(1, Math.ceil(displayedProducts.length / productPageSize));
}
function updatePaginationUI() {
    const pageCount = getProductPageCount();

    pageStatus.textContent = `Page ${productPage + 1} of ${pageCount}`;
    previousPageButton.disabled = productPage === 0;
    nextPageButton.disabled = productPage >= pageCount - 1;
}
function renderProducts(products) {
    productsGrid.replaceChildren();
    displayedProducts = products;
    const productPageSize = Math.max(1, Math.ceil(allProducts.length / maxProductPages));
    const pageCount = Math.max(1, Math.ceil(products.length / productPageSize));
    productPage = Math.min(productPage, pageCount - 1);

    if (products.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'empty-products';
        emptyMessage.textContent = 'No products found matching your criteria.';
        productsGrid.appendChild(emptyMessage);
    } else {
        const pageProducts = products.slice(
            productPage * productPageSize,
            (productPage + 1) * productPageSize
        );
        pageProducts.forEach(product => {
            const card = document.createElement('article');
            card.className = 'product-card';
            const image = document.createElement('img');
            image.src = product.image;
            image.alt = product.title;
            const title = document.createElement('h3');
            title.textContent = product.title;
            const price = document.createElement('p');
            price.className = 'price';
            price.textContent = `$${product.price.toFixed(2)}`;
            const actions = document.createElement('div');
            actions.className = 'card-actions';
            const addButton = document.createElement('button');
            addButton.className = 'btn-blue';
            addButton.textContent = 'Add to Cart';
            addButton.addEventListener('click', () => addToCart(product.id));
            const detailsButton = document.createElement('button');
            detailsButton.className = 'btn-blue';
            detailsButton.textContent = 'Details';
            detailsButton.addEventListener('click', () => {
                dialogImage.src = product.image;
                dialogImage.alt = product.title;
                dialogTitle.textContent = product.title;
                dialogPrice.textContent = `$${product.price.toFixed(2)}`;
                dialogCategory.textContent = `Category: ${product.category}`;
                dialogRating.textContent = `Rating: ${product.rating.rate} / 5 (${product.rating.count} reviews)`;
                dialogDescription.textContent = product.description;
                productDialog.showModal();
            });
            actions.append(addButton, detailsButton);
            card.append(image, title, price, actions);
            productsGrid.appendChild(card);
        });
    }

    updatePaginationUI();
}
function addToCart(productId) {
    const product = allProducts.find(item => item.id === productId);
    if (!product) {
        return;
    }
    const cartItem = cart.find(item => item.id === productId);
    if (cartItem) {
        cartItem.qty += 1;
    } else {
        cart.push({ ...product, qty: 1 });
    }
    updateCartUI();
}
function removeFromCart(productId) {
    const index = cart.findIndex(item => item.id === productId);
    if (index !== -1) {
        cart.splice(index, 1);
    }
    updateCartUI();
}
function updateCartUI() {
    cartItemsList.replaceChildren();
    let totalQty = 0;
    let totalPrice = 0;
    if (cart.length === 0) {
        const emptyCart = document.createElement('li');
        emptyCart.className = 'empty-cart';
        emptyCart.textContent = 'Your cart is empty.';
        cartItemsList.appendChild(emptyCart);
    } else {
        cart.forEach(item => {
            const listItem = document.createElement('li');
            listItem.append(
                document.createTextNode(
                    `${item.title} - $${item.price.toFixed(2)} × ${item.qty} `
                )
            );
            const removeButton = document.createElement('button');
            removeButton.className = 'remove-btn';
            removeButton.textContent = 'Remove';
            removeButton.addEventListener('click', () => removeFromCart(item.id));
            listItem.appendChild(removeButton);
            cartItemsList.appendChild(listItem);
        });
    }

    cart.forEach(item => {
        totalQty += item.qty;
        totalPrice += item.price * item.qty;
    });

    totalQtyEl.textContent = totalQty;
    totalPriceEl.textContent = `$${totalPrice.toFixed(2)}`;
}
function applyFiltersAndSort() {
    if (!validatePriceRange()) {
        return;
    }

    const selectedCategory = categoryFilter.value;
    const sortOrder = sortFilter.value;
    const searchTerm = searchInput.value.trim().toLowerCase();
    const rawMin = Number(minPriceInput.value);
    const rawMax = Number(maxPriceInput.value);
    const minPrice = minPriceInput.value === '' || Number.isNaN(rawMin)
        ? 0
        : Math.max(0, rawMin);
    const maxPrice = maxPriceInput.value === '' || Number.isNaN(rawMax)
        ? Infinity
        : Math.max(0, rawMax);
    let filteredProducts = allProducts.filter(product => {
        const matchesCategory =
            selectedCategory === 'all' || product.category === selectedCategory;
        const matchesSearch = product.title.toLowerCase().includes(searchTerm);
        const matchesPrice = product.price >= minPrice && product.price <= maxPrice;
        return matchesCategory && matchesSearch && matchesPrice;
    });
    if (sortOrder === 'asc') {
        filteredProducts.sort((a, b) => a.price - b.price);
    } else if (sortOrder === 'desc') {
        filteredProducts.sort((a, b) => b.price - a.price);
    }
    productPage = 0;
    renderProducts(filteredProducts);
}
applyFiltersButton.addEventListener('click', applyFiltersAndSort);
minPriceInput.addEventListener('input', () => {
    lastChangedPriceInput = minPriceInput;
    minPriceInput.setCustomValidity('');
    maxPriceInput.setCustomValidity('');
    updatePriceInputLimits();
});
maxPriceInput.addEventListener('input', () => {
    lastChangedPriceInput = maxPriceInput;
    minPriceInput.setCustomValidity('');
    maxPriceInput.setCustomValidity('');
    updatePriceInputLimits();
});
sortFilter.addEventListener('change', applyFiltersAndSort);
let searchDebounce;
searchInput.addEventListener('input', () => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(applyFiltersAndSort, 200);
});
previousPageButton.addEventListener('click', () => {
    if (productPage > 0) {
        productPage -= 1;
        renderProducts(displayedProducts);
    }
});
nextPageButton.addEventListener('click', () => {
    if (productPage < getProductPageCount() - 1) {
        productPage += 1;
        renderProducts(displayedProducts);
    }
});
updatePriceInputLimits();
updateCartUI();
fetchProducts();