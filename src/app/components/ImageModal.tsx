import { useState, useEffect, useRef, useCallback } from 'react';
import { Modal } from 'react-bootstrap';
import axios from 'axios';
import { AuthenticatedImage } from './AuthenticatedImage';
import { KTIcon } from '../../_metronic/helpers'

const API_URL = import.meta.env.VITE_APP_API_URL;

type LogFile = {
	id: number;
	plId: string;
	name: string;
	path: string;
	orgName: string;
	insertDt: string;
};

type GalleryItem = {
	src: string;
	alt: string;
	caption: string;
	fileId: number;
};

type Props = {
	show: boolean;
	handleClose: () => void;
	plId: string | null;
};

const ImageModal: React.FC<Props> = ({ show, handleClose, plId }) => {
	const [allGalleryItems, setAllGalleryItems] = useState<GalleryItem[]>([]);
	const [currentImageIndex, setCurrentImageIndex] = useState(0);
	const [isLoading, setIsLoading] = useState(false); // For initial load
	const [isFetchingMore, setIsFetchingMore] = useState(false); // For subsequent loads
	const [error, setError] = useState<string | null>(null);
	const [page, setPage] = useState(0);
	const [hasMore, setHasMore] = useState(true);
	const objectUrlsRef = useRef<string[]>([]);

	const loadImages = useCallback(async (plId: string, pageToFetch: number) => {
		if (pageToFetch === 0) {
			setIsLoading(true);
			objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
			objectUrlsRef.current = [];
			setAllGalleryItems([]);
		} else {
			setIsFetchingMore(true);
		}
		setError(null);

		try {
			const response = await axios.get(`${API_URL}/v1/equipment/plugin/getLogFile/${plId}`, {
				params: { page: pageToFetch, size: 10 },
			});

			const logFiles: LogFile[] = response.data.content || [];
			setHasMore(!response.data.last);

			const newGalleryItems: GalleryItem[] = [];
			const currentObjectUrls: string[] = [];

			for (const logFile of logFiles) {
				try {
					const fileResponse = await axios.get(`${API_URL}/v1/equipment/plugin/view_file/${logFile.id}`, {
						responseType: 'blob',
					});

					const blob = fileResponse.data;
					if (fileResponse.headers['content-type'] && fileResponse.headers['content-type'].startsWith('image/')) {
						const objectUrl = URL.createObjectURL(blob);
						currentObjectUrls.push(objectUrl);
						newGalleryItems.push({
							src: objectUrl,
							alt: `Log ${logFile.id}`,
							caption: logFile.insertDt,
							fileId: logFile.id,
						});
					}
				} catch (fileError) {
					console.error(`Failed to fetch image for file ${logFile.id}:`, fileError);
				}
			}

			objectUrlsRef.current = [...objectUrlsRef.current, ...currentObjectUrls];
			setAllGalleryItems(prevItems => [...prevItems, ...newGalleryItems]);
			setPage(pageToFetch);

			if (pageToFetch === 0 && newGalleryItems.length === 0) {
				setError('No images found for this plugin.');
			}

		} catch (err) {
			console.error('Failed to fetch log files:', err);
			setError('Failed to fetch log file list.');
		} finally {
			if (pageToFetch === 0) {
				setIsLoading(false);
			} else {
				setIsFetchingMore(false);
			}
		}
	}, []);

	// Effect for initial load
	useEffect(() => {
		if (show && plId) {
			setPage(0);
			setHasMore(true);
			setCurrentImageIndex(0);
			loadImages(plId, 0);
		}
		// Cleanup on close
		return () => {
			if (!show) {
				objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
				objectUrlsRef.current = [];
				setAllGalleryItems([]);
				setCurrentImageIndex(0);
			}
		};
	}, [show, plId, loadImages]);

	// Effect for infinite scroll
	useEffect(() => {
		if (
			!isLoading &&
			!isFetchingMore &&
			hasMore &&
			allGalleryItems.length > 0 &&
			currentImageIndex === allGalleryItems.length - 1
		) {
			if (plId) {
				loadImages(plId, page + 1);
			}
		}
	}, [currentImageIndex, isLoading, isFetchingMore, hasMore, allGalleryItems.length, page, plId, loadImages]);

	const currentImage = allGalleryItems[currentImageIndex];

	const handlePrev = () => {
		setCurrentImageIndex(prevIndex => Math.max(0, prevIndex - 1));
	};

	const handleNext = () => {
		setCurrentImageIndex(prevIndex => Math.min(allGalleryItems.length - 1, prevIndex + 1));
	};

	const timelineRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (timelineRef.current && allGalleryItems.length > 0) {
			const activeThumbnail = timelineRef.current.querySelector('.timeline-thumbnail-wrapper.active') as HTMLElement;
			if (activeThumbnail) {
				const containerWidth = timelineRef.current.offsetWidth;
				const thumbnailWidth = activeThumbnail.offsetWidth;
				const scrollLeft = activeThumbnail.offsetLeft - (containerWidth / 2) + (thumbnailWidth / 2);
				timelineRef.current.scrollLeft = scrollLeft;
			}
		}
	}, [currentImageIndex, allGalleryItems]);

	return (
		<Modal show={show} onHide={handleClose} fullscreen={true} dialogClassName="image-modal-fullscreen image-modal-dialog-transparent">
			<Modal.Body className="p-0 text-center d-flex flex-column justify-content-between align-items-center">
				<button className="btn btn-icon btn-sm position-absolute top-0 end-0 m-3" onClick={handleClose} style={{ zIndex: 1000 }}>
					<KTIcon iconName="cross" className='fs-3x' />
				</button>

				{isLoading && <div className="p-5 text-white">로딩 중...</div>}
				{error && <div className="alert alert-danger m-3">{error}</div>}
				{!isLoading && !error && allGalleryItems.length === 0 && plId && (
					<div className="p-5 text-white">이미지를 찾을 수 없습니다.</div>
				)}

				{currentImage && (
					<>
						<div className="main-image-container d-flex justify-content-center align-items-center flex-grow-1 w-100">
							<button className="btn btn-icon btn-sm ms-2" onClick={handlePrev} disabled={currentImageIndex === 0}>
								<KTIcon iconName="left" className='fs-3x' />
							</button>
							<AuthenticatedImage
								src={currentImage.src}
								alt={currentImage.alt}
								className="w-100"
								style={{ maxHeight: 'calc(100vh - 120px)', objectFit: 'contain' }}
							/>
							<button className="btn btn-icon btn-sm me-2" onClick={handleNext} disabled={currentImageIndex === allGalleryItems.length - 1 && !hasMore}>
								<KTIcon iconName="right" className='fs-3x' />
							</button>
						</div>

						{currentImage.caption && <div className="image-caption text-white mt-2">{currentImage.caption}</div>}

						<div className="image-timeline w-100 p-2 bg-secondary">
                            <div ref={timelineRef} className="timeline-thumbnails d-flex align-items-center overflow-auto pb-2">
								{allGalleryItems.map((item, index) => (
									<div
										key={item.fileId}
										className={`timeline-thumbnail-wrapper ${index === currentImageIndex ? 'active' : ''}`}
										onClick={() => setCurrentImageIndex(index)}
										style={{
											width: '80px',
											height: '60px',
											margin: '0 5px',
											flexShrink: 0,
											cursor: 'pointer',
											border: index === currentImageIndex ? '3px solid #007bff' : '2px solid #ffffffff',
											boxSizing: 'border-box',
											position: 'relative',
										}}
									>
										<img src={item.src} alt={item.alt} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
										{item.caption && <div className="timeline-caption text-white-50" style={{ fontSize: '0.7em', position: 'absolute', bottom: '0', left: '0', right: '0', backgroundColor: 'rgba(0,0,0,0.5)', padding: '2px 0' }}>{item.caption}</div>}
									</div>
								))}
                                {isFetchingMore && <div className="p-5 text-white">로딩 중...</div>}
							</div>
						</div>
					</>
				)}
			</Modal.Body>
		</Modal>
	);
};

export { ImageModal };