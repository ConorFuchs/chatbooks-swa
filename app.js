const express = require('express');
const{db, initDatabase } = require('./database/database');
const app = express();
const PORT = 3000;
const session =require('express-session');
//set up ejs
app.set('view engine', 'ejs');

//middleware for parsing data
app.use(express.urlencoded({extended: false}));
//for css/js/images
app.use(express.static('public'));
//sessions , il change to make more secure
app.use(session({
    secret: 'chatbooks-seshkey',
    resave: false,
    saveUninitialized: false
}));
//home
app.get('/', (req, res) => {

    const search =req.query.search || '';

    //user inputs inserted direct into sql query making it insecuree
    const sql = `
    SELECT * FROM books WHERE title LIKE '%${search}%' OR author LIKE '%${search}%'
    ORDER BY title
    `;



    db.all(sql, (err, books) => {
        if(err) {
            console.error('Error getting books: ', err.message);
            return res.status(500).send('Something went wrong loading books.');
        }
        res.render('index', { books:books, search: search,
             loggedInUsername: req.session.username || null});
    });
});
//individual book routes, added book discussions aswell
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
        const sql = `
        SELECT
        posts.id,
        posts.title,
        posts.content,
        posts.created_at,
        users.username
        FROM posts
        JOIN users ON posts.user_id = users.id
        WHERE posts.book_id= ?
        ORDER BY posts.created_at DESC
        `;

        db.all(sql, [bookId], (err, posts) =>{
            if(err){
                console.error('Error getting discussions:', err.message);
                return res.status(500).send('Something went wrong');
            }
            res.render('book', {
                book: book, posts: posts, loggedInUsername: req.session.username || null

            });
        });
    });
});

//display the discussion form
app.get('/posts/new', (req,res) =>{

    //check if users logged in
    if(!req.session.userId){
        return res.redirect('/login');
    }
    //get books from selection
    db.all('SELECT * FROM books ORDER BY title', (err, books) => {
        if(err){
            console.error('Error getting books:', err.message);
            return res.status(500).send('Something went wrong');
        }
        res.render('newposts', {books: books, loggedInUsername: req.session.username || null,
            error: '',
            success: '',
            selectedBook: req.query.book_id || '',
            title: '',
            content: ''
        });
    });
});

//proccess discussion form
app.post('/posts/new', (req, res) => {
    if(!req.session.userId){
        return res.redirect('/login');
    }

    const {book_id, title, content} = req.body;
    //input validation
    if(!book_id || !title || !content || !title.trim() ||
        !content.trim()){
           
            return db.all('SELECT * FROM books ORDER BY title', (err, books) => {
                if(err){
                    return res.status(500).send('Something wnt wrong');
                }
                return res.status(400).render('newposts', {
                    books: books,
                    loggedInUsername: req.session.username || null,
                    error: 'Complete all fields',
                    success: '',
                    selectedBook: book_id || '',
                    title: title || '',
                    content: content || ''
                });
            });
        }

        const sql= `
        INSERT INTO posts (user_id, book_id, title, content)
        VALUES (?, ?, ?, ?)
        `;

        db.run( sql,[
            req.session.userId,
            book_id,
            title.trim(),
            content.trim()
        ],
        function(err){
            db.all('SELECT * FROM books ORDER BY title', (bookErr, books) =>{
                if(bookErr){
                    return res.status(500).send('Something went wrong');
                }
            
            if(err){
                console.error('Error making discussion', err.message);
                return res.status(500).render('newposts', {
                    books: books,
                    loggedInUsername: req.session.username || null,
                    error: 'Couldnt create discussion, try again',
                    success: '',
                    selectedBook: book_id,
                    title: title,
                    content: content
                });
            }

            return res.redirect('/books/' + book_id);



        });

    });
});

//display individual discussions and comments
app.get('/posts/:id', (req, res) => {
    const postId = req.params.id;
    const postSql= `
    SELECT
    posts.*,
    books.title AS book_title,
    users.username
    FROM posts
    JOIN books ON posts.book_id = books.id
    JOIN users ON posts.user_id = users.id
    WHERE posts.id = ?
    `;

    db.get(postSql, [postId], (err, post) =>{
        if(err){
            console.error('Error getting discussion', err.message);
            return res.status(500).send('Somethings gone wrong');
        }
        if(!post){
            return res.status(404).send('Discussion not found');
        }
        const commentSql = `
        SELECT
        comments.*,
        users.username
        FROM comments
        JOIN users ON comments.user_id = users.id
        WHERE comments.post_id = ?
        ORDER BY comments.created_at ASC
        `;
        db.all(commentSql, [postId], (err, comments)=> {
            if(err){
            console.error('Error getting comments:' , err.message);
            return res.status(500).send('Something went wrong');
        
        }

        res.render('post', {post: post, comments: comments, loggedInUsername: req.session.username || null, error: ''

        });
    });
    });
});

//new comments
app.post('/posts/:id/comments', (req, res) =>{
    if(!req.session.userId) {
        return res.redirect('/login');
    }
    const postId = req.params.id;
    const {content} = req.body;
    //input valid
    if(!content || !content.trim()) {
        return db.get('SELECT id FROM posts WHERE id = ?', [postId], (err, post) => {
            if(err || !post){
                return res.status(400).send('Post not found')
            }

            return db.get(`
                SELECT posts.*, books.title AS book_title, users.username
                FROM posts
                JOIN books ON posts.book_id = books.id
                JOIN users ON posts.user_id = users.id
                WHERE posts.id = ?
                `, [postId], (err,discussion) =>{
                    if(err || !discussion){
                        return res.status(404).send('Discussion not found')
                    }

                    return db.all(`
                        SELECT comments.*, users.username
                        FROM comments
                        JOIN users ON comments.user_id = users.id
                        WHERE comments.post_id = ?
                        ORDER BY comments.created_at ASC
                        `, [postId], (err, comments)=> {
                            if(err){
                                return res.status(500).send('Something went wrong');

                            }
                            return res.status(400).render('post', {
                                post:discussion,
                                comments: comments,
                                loggedInUsername: req.session.username || null,
                                error: 'Enter a comment'
                            });
                        });
                });
        });

    }
    const sql = `
    INSERT INTO comments(user_id, post_id, content)
    VALUES (?, ?, ?)
    `;

    db.run(sql, [
        req.session.userId,
        postId,
        content.trim()],
        
        function(err){
            if(err){
                console.error('Error creating comment: ', err.message);
                return res.status(500).send('Couldnt create comment');
            }
           return res.redirect('/posts/' + postId);
    
    });
});
//route for the register page, receives variables it needs
app.get('/register', (req,res) =>{
    res.render('register', {
        error: '',
        success: '',
        username: '',
        email: '',
        loggedInUsername: req.session.username || null
    });
});

//display the login page
app.get('/login', (req, res) => {
    res.render('login', {
        error: '',
        loggedInUsername: req.session.username || null
    });
});

//process login form, like reg gonna be basic in main branch il sort it in secure
app.post('/login', (req,res) => {
    const {username,password} =req.body;
    if(!username || !password){
        return res.status(400).render('login', {
            error: 'Enter username and password',
            loggedInUsername: req.session.username || null
        });
    }

    const sql=`
    SELECT * FROM users
    WHERE username = ? AND password = ?
    `;

    db.get(sql, [username.trim(), password], (err, user) => {
        if(err){
            console.error('login error', err.message);
            return res.status(500).render('login', {
                error: 'Something went wrong, try again!',
                loggedInUsername: req.session.username || null
            });
        }
        //if no user
        if(!user){
            return res.status(401).render('login', {
                error: 'Incorrect username or password',
                loggedInUsername: req.session.username || null
            });


        }
        //store users id and user and put on homepage
        req.session.userId = user.id;
        req.session.username = user.username;
        res.redirect('/')
    });

});

//logout func
app.get('/logout', (req,res) =>{
    req.session.destroy((err) => {
        if(err){
            console.error('Logout error', err);
            return res.status(500).send('Couldnt log out');

        }
        res.redirect('/');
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
            email:email || '',
            loggedInUsername: req.session.username || null
        });

    }

    if(typeof username !== 'string' || username.trim().length <3){
        return res.status(400).render('register', {
            error: 'Username has to be at least 3 characters',
            success: '',
            username: typeof username === 'string' ? username : '',
            email,
            loggedInUsername: req.session.username || null
        });
    }
    //proper email format
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
        return res.status(400).render('register', {
            error: 'Enter valid email address',
            success: '',
            username,
            email,
            loggedInUsername: req.session.username || null
        });
    }
    
    if(password.length < 8) {
        return res.status(400).render('register', {
            error: 'password must be at least 8 characters.',
            success: '',
            username,
            email,
            loggedInUsername: req.session.username || null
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
                email,
                loggedInUsername: req.session.username || null
            });

        }

        return res.redirect('/login');

    });
});

//initialise database
initDatabase();

//start server
app.listen(PORT, () =>{
    console.log('Running on http://localhost:3000');
});