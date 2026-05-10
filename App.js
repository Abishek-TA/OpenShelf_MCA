import React, { useState, useEffect } from 'react';
import './App.css'; 

function App() {
  const [books, setBooks] = useState([]);
  const [activeView, setActiveView] = useState('home'); 
  const [cart, setCart] = useState([]);
  const [boughtItems, setBoughtItems] = useState([]); 
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);

  const currentUser = { 
    name: "User Name", 
    email: "user@example.com", 
    phone: "555-0123",
    memberSince: "May 2026" 
  };

  const [formData, setFormData] = useState({ 
    title: '', course_code: '', department: '', price: '',
    owner_name: currentUser.name, owner_email: currentUser.email, 
    owner_phone: currentUser.phone, condition: 'Used'
  });

  useEffect(() => { 
    fetchBooks(); 
    fetchPurchaseHistory(); 
  }, []);

  const fetchBooks = () => {
    fetch('http://localhost:5000/api/resources').then(res => res.json()).then(data => setBooks(data));
  };

  const fetchPurchaseHistory = () => {
    fetch(`http://localhost:5000/api/purchases?email=${currentUser.email}`)
      .then(res => res.json()).then(data => setBoughtItems(data));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    fetch('http://localhost:5000/api/resources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    })
    .then(() => {
      fetchBooks();
      setShowForm(false);
      setActiveView('home');
    });
  };

  const addToCart = (book) => {
    if (!cart.find(item => item._id === book._id)) {
      setCart([...cart, book]);
      setSelectedBook(null); 
      alert(`${book.title} added to cart!`);
    } else {
      alert("This book is already in your cart.");
    }
  };

  const resellBook = (book) => {
    if (window.confirm(`Are you sure you want to resell "${book.title}"?`)) {
      const { _id, ...resellData } = book;
      fetch('http://localhost:5000/api/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...resellData,
          owner_name: currentUser.name,
          owner_email: currentUser.email,
          owner_phone: currentUser.phone,
        }),
      })
      .then(() => {
        fetchBooks(); 
        fetchPurchaseHistory();
        alert("Book moved to your active listings!");
      });
    }
  };

  const checkout = () => {
    if (cart.length === 0) return;
    const payload = { buyer_email: currentUser.email, items: cart };
    fetch('http://localhost:5000/api/purchases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    .then(() => {
      alert("Successfully purchased!"); 
      fetchBooks(); 
      fetchPurchaseHistory(); 
      setCart([]); 
      setActiveView('my-listings');
    });
  };

  const getUniquePurchasedBooks = () => {
    const seen = new Set();
    return boughtItems.filter(item => {
      if (seen.has(item.title)) return false;
      seen.add(item.title);
      const isCurrentlyListed = books.some(b => b.title === item.title && b.owner_email === currentUser.email);
      return !isCurrentlyListed;
    });
  };

  return (
    <div className="dashboard-wrapper">
      <aside className="sidebar">
        <div className="sidebar-logo">OpenShelf</div>
        <nav className="menu">
          <button className={activeView === 'home' ? 'active' : ''} onClick={() => setActiveView('home')}>🏠 Market Feed</button>
          <button className={activeView === 'cart' ? 'active' : ''} onClick={() => setActiveView('cart')}>🛒 My Cart ({cart.length})</button>
          <button className={activeView === 'my-listings' ? 'active' : ''} onClick={() => setActiveView('my-listings')}>📚 My Listings</button>
          <button className={activeView === 'profile' ? 'active' : ''} onClick={() => setActiveView('profile')}>👤 Profile</button>
          <button className="add-item-sidebar-btn" onClick={() => setShowForm(true)}>+ Sell Item</button>
        </nav>
      </aside>

      <div className="main-content">
        <header className="top-nav">
          <div className="search-bar">
            <input type="text" placeholder="Search resources..." onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <button className="add-btn" onClick={() => setShowForm(true)}>+ Sell Item</button>
        </header>

        <main className="content-area">
          {activeView === 'home' && (
            <div className="book-grid">
              {books.filter(b => b.title.toLowerCase().includes(searchTerm.toLowerCase())).map(book => (
                <div key={book._id} className="pro-card">
                  <span className="badge">{book.department || 'General'}</span>
                  <h3>{book.title}</h3>
                  <div className="card-footer">
                    <span className="price-tag">${book.price}</span>
                    <button className="add-to-cart-btn" onClick={() => setSelectedBook(book)}>Overview</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeView === 'cart' && (
            <div className="cart-view">
              <h2 className="section-title">Your Shopping Cart</h2>
              {cart.length === 0 ? <p>Your cart is empty.</p> : (
                <>
                  <div className="book-grid">
                    {cart.map((item, i) => (
                      <div key={i} className="pro-card">
                        <h3>{item.title}</h3>
                        <div className="card-footer">
                           <span className="price-tag">${item.price}</span>
                           <button className="cancel-link" style={{width: 'fit-content'}} onClick={() => setCart(cart.filter((_, idx) => idx !== i))}>Remove</button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button className="save-btn" style={{marginTop: '30px', width: '200px'}} onClick={checkout}>Checkout Now</button>
                </>
              )}
            </div>
          )}

          {activeView === 'my-listings' && (
            <div className="listings-view">
              <h2 className="section-title">Active Listings</h2>
              <div className="book-grid">
                {books.filter(b => b.owner_email === currentUser.email).map(b => (
                  <div key={b._id} className="pro-card">
                    <span className="badge">LIVE</span>
                    <h3>{b.title}</h3>
                  </div>
                ))}
              </div>
              <h2 className="section-title" style={{marginTop: '40px'}}>Purchase History</h2>
              <div className="book-grid">
                {getUniquePurchasedBooks().map((item, i) => (
                  <div key={i} className="pro-card bought-card">
                    <span className="badge green">PURCHASED</span>
                    <h3>{item.title}</h3>
                    <button className="resell-btn" onClick={() => resellBook(item)}>Sell this Book</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeView === 'profile' && (
            <div className="profile-view">
              <h2 className="section-title">My Account</h2>
              <div className="profile-card">
                <div className="profile-header">
                  <div className="profile-avatar">{currentUser.name.charAt(0)}</div>
                  <div>
                    <h1 style={{margin: 0, fontSize: '28px'}}>{currentUser.name}</h1>
                    <p style={{color: '#64748b', margin: '5px 0'}}>Member since {currentUser.memberSince}</p>
                  </div>
                </div>
                <div className="profile-grid">
                  <div className="info-group"><span className="info-label">Email</span><span className="info-value">{currentUser.email}</span></div>
                  <div className="info-group"><span className="info-label">Phone</span><span className="info-value">{currentUser.phone}</span></div>
                  <div className="info-group summary-box">
                    <span className="info-label">Activity Summary</span>
                    <span className="info-value">
                      {books.filter(b => b.owner_email === currentUser.email).length} Active Listings | {boughtItems.length} Total Purchases
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {selectedBook && (
        <div className="modal-overlay">
          <div className="modal-box overview-modal">
            <h2>Book Overview</h2>
            <div className="book-details">
              <p><strong>Title:</strong> {selectedBook.title}</p>
              <p><strong>Department:</strong> {selectedBook.department || 'N/A'}</p>
              <p><strong>Price:</strong> ${selectedBook.price}</p>
              <hr />
              <p><strong>Seller:</strong> {selectedBook.owner_name}</p>
              <p><strong>Contact:</strong> {selectedBook.owner_phone}</p>
            </div>
            <button className="save-btn" onClick={() => addToCart(selectedBook)}>Add to Cart</button>
            <button className="cancel-link" onClick={() => setSelectedBook(null)}>Close</button>
          </div>
        </div>
      )}

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h2>List a New Book</h2>
            <form onSubmit={handleSubmit} className="styled-form">
              <input type="text" placeholder="Book Title" required onChange={(e) => setFormData({...formData, title: e.target.value})} />
              <input type="text" placeholder="Department" onChange={(e) => setFormData({...formData, department: e.target.value})} />
              <input type="number" placeholder="Price ($)" required onChange={(e) => setFormData({...formData, price: e.target.value})} />
              <button type="submit" className="save-btn">Post Now</button>
              <button type="button" className="cancel-link" onClick={() => setShowForm(false)}>Cancel</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;