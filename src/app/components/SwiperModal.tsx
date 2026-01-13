import { useState, useEffect, useCallback, useRef } from 'react';
import { Modal } from 'react-bootstrap';
import axios from 'axios';

// Import Swiper React components
import { Swiper, SwiperSlide } from 'swiper/react';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/free-mode';
import 'swiper/css/navigation';
import 'swiper/css/thumbs';

// import required modules
import { Navigation } from 'swiper/modules';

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
	caption: string; // For Swiper, subHtml is not directly used, we'll render it
	fileId: number;
};

type Props = {
	show: boolean;
	handleClose: () => void;
	plId: string | null;
};

const SwiperModal: React.FC<Props> = ({ show, handleClose, plId }) => {
	const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
	const [page, setPage] = useState(0);
	const [hasMore, setHasMore] = useState(true);
	const [isLoading, setIsLoading] = useState(false);
	  const [error, setError] = useState<string | null>(null);
	  const [thumbsSwiper, setThumbsSwiper] = useState<any>(null);
	
	  const isLoadingRef = useRef(isLoading);
	  const hasMoreRef = useRef(hasMore);
	
	  useEffect(() => {
	    isLoadingRef.current = isLoading;
	  }, [isLoading]);
	
	  useEffect(() => {
	    hasMoreRef.current = hasMore;
	  }, [hasMore]);
	
	  console.log('SwiperModal render:', { plId, show });
	
	  const fetchLogFiles = useCallback(async (pluginId: string, pageNum: number) => {
	    if (isLoadingRef.current || !hasMoreRef.current) return;
		setIsLoading(true);
		setError(null);

		console.log('Fetching log files for plugin:', pluginId, 'page:', pageNum);

		try {
			const response = await axios.get(`${API_URL}/v1/equipment/plugin/getLogFile/${pluginId}`, {
				params: { page: pageNum, size: 20 },
			});

			const logFiles: LogFile[] = response.data.content || [];
			const newGalleryItems: GalleryItem[] = [];
			const objectUrls: string[] = []; // To keep track of object URLs for cleanup

			for (const logFile of logFiles) {
				try {
					const fileResponse = await axios.get(`${API_URL}/v1/equipment/plugin/view_file/${logFile.id}`, {
						responseType: 'blob',
					});

					const blob = fileResponse.data;
					if (fileResponse.headers['content-type'] && fileResponse.headers['content-type'].startsWith('image/')) {
						const objectUrl = URL.createObjectURL(blob);
						objectUrls.push(objectUrl);
						newGalleryItems.push({
							src: objectUrl,
							alt: `Log ${logFile.id}`,
							caption: logFile.insertDt,
							fileId: logFile.id,
						});
					} else {
						console.warn(`File ${logFile.id} is not an image.`);
					}
				} catch (fileError) {
					console.error(`Failed to fetch image for file ${logFile.id}:`, fileError);
				}
			}

			setGalleryItems((prevItems) => {
				return [...prevItems, ...newGalleryItems];
			});
			setPage(pageNum + 1);
			setHasMore(logFiles.length === 20);

		} catch (err) {
			console.error('Failed to fetch log files:', err);
			setError('Failed to load log files.');
		    } finally {
		      setIsLoading(false);
		    }
		  }, [plId, setIsLoading, setError, setGalleryItems, setPage, setHasMore]);
	// Effect for initial fetch and reset when modal opens or plId changes
	useEffect(() => {
		console.log('Modal show state changed:', show, 'plId:', plId);
		if (show && plId) {
			// Reset state
			setGalleryItems([]);
			setPage(0);
			setHasMore(true);
			setIsLoading(false);
			setError(null);
			// Trigger initial fetch
			fetchLogFiles(plId, 0);
		}
	}, [show, plId, fetchLogFiles]);

	// Effect for cleanup when modal closes
	useEffect(() => {
		if (!show) {
			galleryItems.forEach(item => URL.revokeObjectURL(item.src));
		}
	}, [show, galleryItems]);

	const onReachEnd = useCallback(() => {
		if (hasMore && !isLoading && plId) {
			fetchLogFiles(plId, page);
		}
	}, [galleryItems, hasMore, isLoading, plId, page, fetchLogFiles]);


	return (
		<Modal show={show} onHide={handleClose} fullscreen={true} dialogClassName="swiper-modal">
			<Modal.Header closeButton>
				<Modal.Title>플러그인 로그 이미지</Modal.Title>
			</Modal.Header>
			<Modal.Body className="p-0">
				{error && <div className="alert alert-danger m-3">{error}</div>}
				{isLoading && galleryItems.length === 0 && <div className="text-center p-5">로딩 중...</div>}
				{galleryItems.length > 0 ? (
					<>
						<Swiper
							style={{
								'--swiper-navigation-color': '#fff',
								'--swiper-pagination-color': '#fff',
							} as React.CSSProperties}
							loop={false}
							spaceBetween={10}
							navigation={true}
							modules={[Navigation]}
							className="mySwiper2"
							onReachEnd={onReachEnd}
						>
							{galleryItems.map((item, index) => (
								<SwiperSlide key={item.fileId || index}>
									<img src={item.src} alt={item.alt} style={{ maxWidth: '100%', maxHeight: 'calc(100vh - 200px)', objectFit: 'contain' }} />
									{item.caption && <div className="swiper-caption">{item.caption}</div>}
								</SwiperSlide>
							))}
						</Swiper>
					</>
				) : !isLoading && !error && <div className="text-center p-5">조회된 이미지가 없습니다.</div>}
			</Modal.Body>
		</Modal>
	);
};

export { SwiperModal };