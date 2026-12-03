const express = require('express');
const{db, initDatabase } = require('./database/database');
const app = express();
const PORT = 3000;
//set up ejs
app.set('view engine', 'ejs');

//middleware for parsing data
app.use(express.urlencoded({extended: false}));
//for css/js/images
app.use(express.static('public'));

//home
app.get('/', (req, res) => {

    const search =req.query.search || '';

    const sql = `
    SELECT * FROM books WHERE title LIKE ? OR author LIKE ?
    ORDER BY title
    `;

    const searchTerm = `%${search}%`;

    db.all(sql, [searchTerm, searchTerm], (err, books) => {
        if(err) {
            console.error('Error getting books: ', err.message);
            return res.status(500).send('Something went wrong loading books.');
        }
        res.render('index', { books:books, search: search});
    });
});
//individual book routes
app.get('/books/:id', (req, res) => {
    const bookId = req.params.id;

    db.get('SELECT * FROM books WHERE id = ?', [bookId], (err, book) =>{
        if(err){
            console.error('Error getting book:', err.message);
            return res.status(500).send('Something went wrong');
        }
        if(!book){
            return res.status(404).send('Book not found');            
        }
        res.render('book', {book: book});
    });
});
//route for the register page, receives variables it needs
app.get('/register', (req,res) =>{
    res.render('register', {
        error: '',
        success: '',
        username: '',
        email: ''
    });
});

//process the reg form, gonna just store as plaintext for now and add hashing in my secure branch
app.post('/register', (req, res) => {
    //gets info from form
    const {username, email, password} = req.body;
    //basic input vali
    if(!username || !email || !password){
        return res.status(400).render('register', {
            error:'Please complete all fields',
            success: '',
            username: username || '',
            email:email || ''
        });

    }

    if(typeof username !== 'string' || username.trim().length <3){
        return res.status(400).render('register', {
            error: 'Username has to be at least 3 characters',
            success: '',
            username: typeof username === 'string' ? username : '',
            email
        });
    }
    //proper email format
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
        return res.status(400).render('register', {
            error: 'Enter valid email address',
            success: '',
            username,
            email
        });
    }
    
    if(password.length < 8) {
        return res.status(400).render('register', {
            error: 'password must be at least 8 characters.',
            success: '',
            username,
            email
        });

    }
    //add submitted forms into users if it meets checks
    const sql = `
    INSERT INTO users (username, email, password)
    VALUES (?, ?, ?)
    `;

    db.run(sql, [username.trim(), email.trim(), password], function(err){
        if(err){
            console.error('Registration error:', err.message);
            return res.status(400).render('register', {
                error: 'Registration failed. Details may already exist',
                success: '',
                username,
                email
            });

        }

        res.render('register', {
            error:'',
            success: 'Registration successful',
            username: '',
            email:''
        });

    });
});

//initialise database
initDatabase();

//start server
app.listen(PORT, () =>{
    console.log('Running on http://localhost:3000');
});