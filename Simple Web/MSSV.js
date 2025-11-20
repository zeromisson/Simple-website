document.addEventListener("DOMContentLoaded", () => {
  const container = document.querySelector(".image-container");
  const numCols = 4;
  
  // Khai báo biến cols là let, mặc dù ít dùng trong Handlebars
  let cols = []; 
  const MSSV = "12345678"; // Giả định MSSV để tạo link ảnh mặc định
  const STORAGE_KEY = 'image_list_cau3';

  // --- HÀM XỬ LÝ SỰ KIỆN CHUNG (Sử dụng cho Cau 2 và Cau 3) ---
  const attachEventListeners = (isCau3 = false, renderFunction = null) => {
    // Chỉ gắn sự kiện nếu đây là trang Câu 2 hoặc Câu 3
    if (document.querySelector('.page-cau2') || document.querySelector('.page-cau3')) {
        // Grayscale (MSSV Chẵn): filter: grayscale(100%)
        document.querySelectorAll(".action-grayscale").forEach(button => {
            button.addEventListener("click", (e) => {
                const img = e.target.closest(".card").querySelector("img");
                img.style.filter = 'grayscale(100%)'; 
            });
        });

        // Refresh / Reset
        document.querySelectorAll(".action-refresh").forEach(button => {
            button.addEventListener("click", (e) => {
                const img = e.target.closest(".card").querySelector("img");
                img.style.filter = 'none'; // Reset filter
            });
        });
        
        // Delete (Xóa cả cột)
        document.querySelectorAll(".action-delete").forEach(button => {
            button.addEventListener("click", (e) => {
                const card = e.target.closest(".card");
                const cardCol = e.target.closest(".col-12");
                const imgId = card.dataset.imgId;

                if (confirm("Bạn có chắc muốn xóa hình này không?")) { // Yêu cầu Câu 3
                    cardCol.remove();
                    
                    if (isCau3 && renderFunction) {
                      // Xóa khỏi localStorage và render lại danh sách
                      let images = JSON.parse(localStorage.getItem(STORAGE_KEY));
                      images = images.filter(img => img.id !== imgId);
                      localStorage.setItem(STORAGE_KEY, JSON.stringify(images));
                      // Không cần render lại toàn bộ, chỉ cần xóa DOM element là đủ.
                      // renderFunction(images); // Có thể dùng cách này nếu cần render lại
                    }
                }
            });
        });
    }
  };


  // --- LOGIC GỐC: KHỞI TẠO CÂU 1 (WEB TĨNH) ---
  const initCau1 = () => {
    // ... (Giữ nguyên logic tạo 4 cột, chèn 12 ảnh tĩnh, và xử lý form) ...
    // Mã của bạn từ file MSSV.js gốc
    container.innerHTML = "";
    cols.length = 0; // Reset cols array

    // Tạo 4 cột
    for (let i = 0; i < numCols; i++) {
        const col = document.createElement("div");
        col.classList.add("col-12", "col-md-3");
        container.appendChild(col);
        cols.push(col);
    }
    
    // Danh sách ảnh mặc định
    const images = [];
    for (let i = 1; i <= 12; i++) {
        images.push({ src: `images/${i}.jpg`, author: `Author ${i}` });
    }

    // Hàm tạo Card HTML cho Câu 1 (KHÔNG có class action-*)
    const createCau1CardHTML = (img) => {
      return `
        <div class="card shadow-sm">
          <img src="${img.src}" class="card-img-top" alt="${img.author}">
          <div class="card-body text-center">
            <h6>${img.author}</h6>
            <div class="d-flex justify-content-center gap-3">
              <i class="bi bi-droplet"></i>
              <i class="bi bi-arrow-clockwise"></i>
              <i class="bi bi-trash text-danger"></i>
            </div>
          </div>
        </div>`;
    };

    // Chia ảnh lần lượt theo cột
    images.forEach((img, index) => {
      const colIndex = index % numCols;
      const card = createCau1CardHTML(img);
      cols[colIndex].innerHTML += card;
    });

    // Xử lý form thêm hình mới (Dùng lại hàm tạo Card của Câu 1)
    const form = document.getElementById("addImageForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const url = document.getElementById("imgUrl").value;
      const author = document.getElementById("author").value;
      
      const cardHTML = createCau1CardHTML({src: url, author: author});
      
      const newCol = document.createElement('div');
      newCol.classList.add("col-12", "col-md-3");
      newCol.innerHTML = cardHTML;

      cols[0].prepend(newCol); 
      
      form.reset();
      bootstrap.Modal.getInstance(document.getElementById("addModal")).hide();
    });

    document.getElementById("btn-default").addEventListener("click", () => {
      location.reload();
    });
  };
  
  // --- LOGIC MỚI: CÂU 2 (WEB ĐỘNG, API, HANDLEBARS) ---
  const initCau2 = () => {
    // ... (Giữ nguyên logic của initCau2 từ phản hồi trước) ...
    if (typeof Handlebars === 'undefined') {
        container.innerHTML = '<p class="text-center text-danger w-100 p-5">Lỗi: Handlebars JS chưa được tải cho Câu 2.</p>';
        return;
    }
    
    const templateSource = document.getElementById('image-card-template').innerHTML;
    const template = Handlebars.compile(templateSource);

    const fetchDataAndRender = async (page = 7, limit = 12) => {
        container.innerHTML = '<div class="text-center w-100 p-5"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div><p class="mt-2">Đang tải ảnh...</p></div>';

        const apiUrl = `https://picsum.photos/v2/list?page=${page}&limit=${limit}`;
        const backupUrl = `vendor/data.json`; 
        let images = [];

        try {
            const response = await fetch(apiUrl);
            if (!response.ok) throw new Error("Lỗi API, dùng nội bộ.");
            images = await response.json();
        } catch (error) {
            console.warn(error);
            try {
                const backupResponse = await fetch(backupUrl);
                images = await backupResponse.json();
            } catch (backupError) {
                console.error("Không thể tải dữ liệu hình ảnh.", backupError);
                container.innerHTML = '<p class="text-center text-danger w-100 p-5">Không thể tải dữ liệu hình ảnh.</p>';
                return;
            }
        }
        
        const html = template({ images: images });
        container.innerHTML = html;
        
        attachEventListeners();
    };

    const form = document.getElementById("addImageForm");
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const url = document.getElementById("imgUrl").value;
        const author = document.getElementById("author").value;
        
        const newImage = { 
            id: 'new-' + Date.now(), 
            download_url: url,
            author: author 
        };
        
        const newCardHtml = template({ images: [newImage] }); 
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = newCardHtml;
        const newCol = tempDiv.firstChild;
        
        container.prepend(newCol); 

        attachEventListeners(); 
        
        form.reset();
        bootstrap.Modal.getInstance(document.getElementById("addModal")).hide();
    });

    document.getElementById("btn-default").addEventListener("click", () => {
        location.reload(); 
    });

    fetchDataAndRender();
  };


  // --- LOGIC MỚI: CÂU 3 (LOCAL STORAGE, VALIDATION) ---
  const initCau3 = () => {
    if (typeof Handlebars === 'undefined') {
        container.innerHTML = '<p class="text-center text-danger w-100 p-5">Lỗi: Handlebars JS chưa được tải cho Câu 3.</p>';
        return;
    }
    
    const templateSource = document.getElementById('image-card-template').innerHTML;
    const template = Handlebars.compile(templateSource);

    // 1. Hàm Tải ảnh API Mặc định
    const fetchDefaultImages = async (page = 7, limit = 12) => {
        const apiUrl = `https://picsum.photos/v2/list?page=${page}&limit=${limit}`;
        const backupUrl = `vendor/data.json`; 
        let images = [];

        try {
            const response = await fetch(apiUrl);
            if (!response.ok) throw new Error("Lỗi API, dùng nội bộ.");
            images = await response.json();
        } catch (error) {
            try {
                const backupResponse = await fetch(backupUrl);
                images = await backupResponse.json();
            } catch (backupError) {
                console.error("Không thể tải dữ liệu hình ảnh.", backupError);
            }
        }
        return images;
    };
    
    // 2. Hàm Render danh sách ảnh
    const renderImages = (images) => {
      container.innerHTML = '<div class="text-center w-100 p-5"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div><p class="mt-2">Đang tải ảnh...</p></div>';

      const html = template({ images: images });
      container.innerHTML = html;
      
      // Gắn sự kiện Delete (Trash) - truyền cờ isCau3 và hàm renderImages
      attachEventListeners(true, renderImages); 
    };

    // 3. Hàm Load/Init
    const loadImages = async () => {
      let images = JSON.parse(localStorage.getItem(STORAGE_KEY));

      if (!images || images.length === 0) {
        // Nếu không có trong LocalStorage, tải mặc định
        images = await fetchDefaultImages();
        // Lưu lại vào LocalStorage
        localStorage.setItem(STORAGE_KEY, JSON.stringify(images));
      }
      
      renderImages(images);
    };

    // 4. Xử lý Form Thêm Hình Mới (Validation)
    const form = document.getElementById("addImageForm");
    const imgUrlInput = document.getElementById("imgUrl");
    const authorInput = document.getElementById("author");

    form.addEventListener("submit", (e) => {
        e.preventDefault(); // Ngăn form submit mặc định

        let isValid = true;
        const author = authorInput.value.trim();
        let url = imgUrlInput.value.trim();
        
        // Validation: Tên tác giả
        if (author === "") {
            authorInput.classList.add('is-invalid');
            isValid = false;
        } else {
            authorInput.classList.remove('is-invalid');
        }

        // Validation: Địa chỉ URL
        if (url !== "" && !imgUrlInput.checkValidity()) {
            imgUrlInput.classList.add('is-invalid');
            isValid = false;
        } else {
            imgUrlInput.classList.remove('is-invalid');
        }
        
        if (!isValid) return; // Dừng nếu validation thất bại
        
        // Nếu URL rỗng, dùng hình mặc định
        if (url === "") {
            url = `https://picsum.photos/seed/${MSSV}/200/300?random=${Date.now()}`;
        }

        // Tạo đối tượng hình mới
        const newImage = { 
            id: 'new-' + Date.now(), 
            download_url: url,
            author: author 
        };

        // 5. Thêm vào danh sách và LocalStorage
        let images = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        images.unshift(newImage); // Thêm vào đầu danh sách
        localStorage.setItem(STORAGE_KEY, JSON.stringify(images));
        
        // Đóng Modal và hiển thị lại danh sách
        form.reset();
        bootstrap.Modal.getInstance(document.getElementById("addModal")).hide();
        renderImages(images);
    });

    // 6. Nút Hiển thị Danh sách Mặc định
    document.getElementById("btn-default").addEventListener("click", async () => {
      if (confirm("Các hình bạn đã thêm trước đó nếu có sẽ bị mất. Bạn có chắc muốn hiển thị danh sách mặc định không?")) {
          // Xóa localStorage
          localStorage.removeItem(STORAGE_KEY);
          // Tải danh sách mặc định mới
          const defaultImages = await fetchDefaultImages();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultImages));
          renderImages(defaultImages);
      }
    });

    // Bắt đầu tải ảnh khi trang load (từ localStorage hoặc API)
    loadImages();
  };

  // --- LOGIC PHÂN LUỒNG CHÍNH ---
  
  if (document.querySelector('.page-cau3')) {
      // Chạy logic Web động nâng cao (LocalStorage, Validation)
      initCau3();
  } else if (document.querySelector('.page-cau2')) {
      // Chạy logic Web động cơ bản (API, Handlebars)
      initCau2();
  } else if (document.querySelector('.page-cau1')) {
      // Chạy logic Web tĩnh
      initCau1();
  } else {
      // Mặc định
      initCau1();
  }
});