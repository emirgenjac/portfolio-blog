import React, { useEffect, useState } from 'react';
import API from '../api/axios';
import '../styles/Blog.css';
import AuthorImage from '../assets/eeeeee.png';
import {useNavigate} from "react-router-dom";
import ApiLoading from '../components/ApiLoading';
import { useDocumentMeta } from '../seo/useDocumentMeta';
import { DEFAULT_DESCRIPTION, pageTitle } from '../seo/site';
import { readCachedPosts, writeCachedPosts } from '../api/blogCache';
import { readBootJson } from '../api/bootData';

const DEV_COVERS = [
    "https://www.jeeviacademy.com/wp-content/uploads/2026/02/unnamed-6-1024x572.png",
    "https://cdn.hashnode.com/res/hashnode/image/upload/v1727189954879/e900e0d8-773d-48ef-85e7-bfc0c9f0d33b.png",
    "https://i.imgur.com/QuyvZM6.png",
    "https://sbnxiexidrjwubdfjepb.supabase.co/storage/v1/object/public/uploads/super_event/2cf84f48-9582-4d66-9c69-87285edf62a7/b17a89a7-eb98-4341-98ce-428c1e632951.png",
    "https://assets.bytebytego.com/diagrams/0152-cookies-session-jwt.png",
    "https://fazuoi.gov.ba/media/acfgallery/content/391/1/Stratte7_original.JPG",
    "https://www.mend.io/wp-content/uploads/2026/11/Java4Shell.png",
];

function newestFirst(posts) {
    return [...posts].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

function coverSrc(post, index, override) {
    if (override) return override;
    const url = typeof post?.coverImageUrl === "string" ? post.coverImageUrl.trim() : "";
    if (process.env.NODE_ENV === "development" && !/^https?:\/\//i.test(url)) {
        return DEV_COVERS[index % DEV_COVERS.length];
    }
    return url;
}

function initialPosts() {
    const boot = readBootJson("boot-posts");
    if (Array.isArray(boot) && boot.length) {
        return newestFirst(boot);
    }
    const cachedPosts = readCachedPosts();
    return cachedPosts ? newestFirst(cachedPosts) : [];
}

const Blog = () => {
    const [posts, setPosts] = useState(initialPosts);
    const [loading, setLoading] = useState(() => initialPosts().length === 0);
    const [error, setError] = useState('');
    const [coverOverrides, setCoverOverrides] = useState({});
    const navigate = useNavigate();
    useDocumentMeta({
        title: pageTitle('Blog'),
        description: DEFAULT_DESCRIPTION,
        path: '/blog',
    });

    useEffect(() => {
        API.get('/blog')
            .then(response => {
                const next = newestFirst(Array.isArray(response.data) ? response.data : []);
                writeCachedPosts(next);
                setPosts(next);
                setError('');
            })
            .catch(err => {
                console.error(err);
                if (!readCachedPosts()) {
                    setError('Could not fetch posts. The server may be waking up - wait a moment and refresh.');
                }
            })
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <ApiLoading title="Blog Posts" />;
    if (error) {
        return (
            <>
                <h1 className="main-title">Blog Posts</h1>
                <p>{error}</p>
            </>
        );
    }
    if (posts.length === 0) {
        return (
            <>
                <h1 className="main-title">Blog Posts</h1>
                <p>No posts yet.</p>
            </>
        );
    }

    return (<>
            <h1 className={"main-title"}>Blog Posts</h1>
        <div className="posts-container">
            {posts.map((post, index) => (
                <div key={post.id} className="blog_post" onClick={() => navigate(`/blog/${post.id}`)}>
                    <div className="post-cover">
                        <img
                            src={coverSrc(post, index, coverOverrides[post.id])}
                            alt={post.title || 'Cover'}
                            className={"post-cover-image"}
                            loading={index === 0 ? "eager" : "lazy"}
                            fetchPriority={index === 0 ? "high" : "low"}
                            decoding="async"
                            onError={() => {
                                if (process.env.NODE_ENV !== "development") return;
                                setCoverOverrides((prev) => {
                                    if (prev[post.id]) return prev;
                                    const current = coverSrc(post, index);
                                    const next = DEV_COVERS.find((url) => url !== current) || DEV_COVERS[index % DEV_COVERS.length];
                                    if (!next || next === current) return prev;
                                    return { ...prev, [post.id]: next };
                                });
                            }}
                        />
                    </div>
                    <h2 className={"post-title"}>{post.title}</h2>
                    <hr className={"hr"}/>
                    <p className="post-tagline">{post.tagline}</p>
                    <div className={"post-metadata"}>
                    <div className={"author-data"}>
                        <img src={AuthorImage} alt="Emir Genjac" className={"author-image"}/>
                        <p>Emir Genjac</p>
                    </div>

                    </div>
                </div>
            ))}
        </div>
        </>
    );
};

export default Blog;