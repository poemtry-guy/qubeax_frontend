import { useState, useEffect } from 'react';
import axios from 'axios';

type Props = {
	src: string;
	alt: string;
	style?: React.CSSProperties;
	className?: string;
};

const AuthenticatedImage: React.FC<Props> = ({ src, alt, style, className }) => {
	const [imageUrl, setImageUrl] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let objectUrl: string | null = null;
		setImageUrl(null);
		setError(null);

		const fetchImage = async () => {
			try {
				const response = await axios.get(src, {
					responseType: 'blob',
				});
				const blob = response.data;
				if (response.headers['content-type'] && response.headers['content-type'].startsWith('image/')) {
					objectUrl = URL.createObjectURL(blob);
					setImageUrl(objectUrl);
				} else {
					console.error('Response is not an image:', response.headers['content-type']);
					setError('Response is not an image');
				}
			} catch (err) {
				console.error('Failed to fetch image:', err);
				setError('Failed to load image');
			}
		};

		if (src) {
			fetchImage();
		} else {
			setError('No image source provided');
		}

		return () => {
			if (objectUrl) {
				URL.revokeObjectURL(objectUrl);
			}
		};
	}, [src]);

	if (error) {
		return <div className='d-flex justify-content-center align-items-center h-100 w-100 bg-light text-muted'>no-image</div>;
	}

	if (!imageUrl) {
		return <div className='d-flex justify-content-center align-items-center h-100 w-100'><span className="spinner-border spinner-border-sm"></span></div>;
	}

	return <img src={imageUrl} alt={alt} style={style} className={className} />;
};

export { AuthenticatedImage };
